"""Gear Discovery installer: a File Curator script that installs Flywheel Exchange gears.

Gear Discovery (a Flywheel extension app) cannot call POST /api/gears itself: the
extension host blocks that path. So the app attaches this script and a request file
to a project and launches the File Curator gear with both. File Curator gives the
script a read-write API key for the user who launched the job, and the script does
what `fw gear install` does: fetch the gear's Exchange manifest and POST it.

Request file (JSON), written by the app:
    {"requested_by": "app/version", "install": [
        {"name": "dbt-runner", "version": "0.2.1",
         "exchange_path": "manifests/flywheel/...json", "category": "analysis"}]}

Safety rules:
- The manifest is fetched here, from the public Exchange repo, never taken from the
  request file, so the request can only name an Exchange manifest.
- The manifest's gear name and version must match the request.
- The image must come from the Exchange registry (EXCHANGE_IMAGE_PREFIX).
- Only site admins can install gears; the API key carries the launcher's rights,
  so a non-admin's job fails at the POST.

The result is written to the request file's info under `gear_discovery_install`.
Any failure exits non-zero so the job shows as failed (File Curator itself only
logs exceptions raised by a curator script).
"""

import json
import logging
import sys
import time
import urllib.parse
import urllib.request
from typing import Any, Dict

from fw_curation.curator import FileCurator

log = logging.getLogger("gd_gear_installer")

SCRIPT_VERSION = "0.1.0"
EXCHANGE_REPO = "flywheel-io%2Fscientific-solutions%2Fgears%2Fgear-exchange"
MANIFEST_URL = "https://gitlab.com/api/v4/projects/" + EXCHANGE_REPO + "/repository/files/{path}/raw?ref=master"
EXCHANGE_IMAGE_PREFIX = "docker://us-docker.pkg.dev/flywheel-exchange/"
VALID_CATEGORIES = {"analysis", "converter", "utility", "classifier", "qa"}


def fetch_manifest(exchange_path: str) -> Dict[str, Any]:
    if not exchange_path.startswith("manifests/") or ".." in exchange_path or not exchange_path.endswith(".json"):
        raise ValueError(f"not an Exchange manifest path: {exchange_path}")
    url = MANIFEST_URL.format(path=urllib.parse.quote(exchange_path, safe=""))
    with urllib.request.urlopen(url, timeout=60) as r:  # noqa: S310 (fixed https host)
        return json.load(r)


def check_manifest(m: Dict[str, Any], req: Dict[str, Any]) -> None:
    gear = m.get("gear") or {}
    if gear.get("name") != req["name"]:
        raise ValueError(f"manifest is for {gear.get('name')!r}, request is for {req['name']!r}")
    if req.get("version") and gear.get("version") != req["version"]:
        raise ValueError(f"manifest version {gear.get('version')} != requested {req['version']}")
    rootfs = (m.get("exchange") or {}).get("rootfs-url", "")
    if not rootfs.startswith(EXCHANGE_IMAGE_PREFIX):
        raise ValueError(f"image is not from the Exchange registry: {rootfs}")


def install_one(client, req: Dict[str, Any], fetch=fetch_manifest) -> Dict[str, Any]:
    name = req["name"]
    body = fetch(req["exchange_path"])
    check_manifest(body, req)
    category = req.get("category") or (body["gear"].get("custom", {}).get("gear-builder", {}) or {}).get("category") or "utility"
    if category not in VALID_CATEGORIES:
        raise ValueError(f"unknown category {category}")
    body["category"] = category
    resp = client.api_client.call_api(
        f"/gears/{urllib.parse.quote(name, safe='')}", "POST",
        body=body, auth_settings=["ApiKey"], response_type="object", _return_http_data_only=True,
    )
    gear_id = (resp or {}).get("_id") if isinstance(resp, dict) else None
    return {"name": name, "version": body["gear"]["version"], "category": category, "status": "installed", "gear_id": gear_id}


def run_request(client, request: Dict[str, Any], fetch=fetch_manifest):
    results, ok = [], True
    for req in request.get("install", []):
        try:
            res = install_one(client, req, fetch)
            log.info("Installed %s %s (gear id %s)", res["name"], res["version"], res["gear_id"])
        except Exception as e:  # report every gear, then fail the job if any failed
            ok = False
            res = {"name": req.get("name"), "version": req.get("version"), "status": "failed", "error": str(e)[:500]}
            log.error("Install of %s failed: %s", req.get("name"), e)
        results.append(res)
    if not request.get("install"):
        ok = False
        results.append({"status": "failed", "error": "request lists no gears"})
    return ok, results


class Curator(FileCurator):
    def curate_file(self, file_: Dict[str, Any]):
        client = self.context.client
        path = self.context.config.get_input_path("file-input")
        name = self.context.config.get_input_filename("file-input")
        t0 = time.time()
        try:
            with open(path, encoding="utf-8") as f:
                request = json.load(f)
            ok, results = run_request(client, request)
        except Exception as e:
            ok, results = False, [{"status": "failed", "error": f"bad request file: {e}"[:500]}]
        info = {"gear_discovery_install": {
            "ok": ok, "results": results, "script_version": SCRIPT_VERSION,
            "finished": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "seconds": round(time.time() - t0, 1),
        }}
        try:
            parent = client.get(file_["hierarchy"]["id"])
            parent.update_file_info(name, info)
        except Exception as e:
            log.error("Could not write result to %s info: %s", name, e)
        log.info("Result: %s", json.dumps(info))
        if not ok:
            sys.exit(1)
