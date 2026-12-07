from typing import Any, Dict, Optional

from supabase import create_client, Client
from .config import settings


def get_supabase() -> Client:
    return create_client(settings.svx_supabase_url, settings.svx_service_role_key)


def _normalize_single_rpc_row(data: Any) -> Optional[Dict[str, Any]]:
    """
    Supabase RPC bazen:
    - None
    - dict
    - [dict]
    döndürebilir.

    Biz burada hepsini tek bir dict veya None olacak şekilde normalize ediyoruz.
    """
    if data is None:
        return None

    if isinstance(data, dict):
        return data

    if isinstance(data, list):
        if not data:
            return None
        first = data[0]
        if isinstance(first, dict):
            return first
        raise TypeError(f"Expected first list item to be dict, got {type(first)}")

    raise TypeError(f"Unexpected RPC result type: {type(data)}")


# ----------------------------------------------------
# JOB QUEUE
# ----------------------------------------------------

def take_one_startup_document_job() -> Optional[Dict[str, Any]]:
    """
    Atomically fetches one pending job via RPC and always returns:
    - dict, or
    - None
    """
    supabase = get_supabase()
    res = supabase.rpc("take_one_startup_document_job").execute()
    return _normalize_single_rpc_row(res.data)


# ----------------------------------------------------
# DOCUMENT FETCH
# ----------------------------------------------------

def get_startup_document_by_id(startup_document_id: str) -> Optional[Dict[str, Any]]:
    supabase = get_supabase()

    res = (
        supabase.table("startup_documents")
        .select("*")
        .eq("id", startup_document_id)
        .single()
        .execute()
    )

    if not res.data:
        return None

    if not isinstance(res.data, dict):
        raise TypeError(f"startup_documents row must be dict, got {type(res.data)}")

    return res.data


# ----------------------------------------------------
# JOB SUCCESS
# ----------------------------------------------------

def complete_startup_document_job(
    *,
    job_id: str,
    startup_document_id: str,
    startup_id: str,
    insight_payload: Dict[str, Any],
) -> None:
    """
    Expects a normalized payload shaped like:
    {
        "doc_type": ...,
        "extracted": ...,
        "missing_fields": ...,
        "confidence": ...,
        "warnings": ...,
        "model_name": ...,
        "prompt_version": ...
    }
    """
    supabase = get_supabase()

    payload = {
        "p_job_id": job_id,
        "p_startup_document_id": startup_document_id,
        "p_startup_id": startup_id,
        "p_doc_type": insight_payload["doc_type"],
        "p_extracted": insight_payload["extracted"],
        "p_missing_fields": insight_payload["missing_fields"],
        "p_confidence": insight_payload["confidence"],
        "p_warnings": insight_payload["warnings"],
        "p_model_name": insight_payload["model_name"],
        "p_prompt_version": insight_payload["prompt_version"],
    }

    supabase.rpc("complete_startup_document_job", payload).execute()


# ----------------------------------------------------
# JOB ERROR
# ----------------------------------------------------

def fail_startup_document_job(
    *,
    job_id: str,
    message: str,
    code: str,
    worker_info: Optional[Dict[str, Any]] = None,
) -> None:
    supabase = get_supabase()

    payload = {
        "p_job_id": job_id,
        "p_error_message": message,
        "p_error_code": code,
        "p_worker_info": worker_info or {},
    }

    supabase.rpc("fail_startup_document_job", payload).execute()