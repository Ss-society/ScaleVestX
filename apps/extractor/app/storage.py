from app.db import get_supabase


def download_file_bytes(path: str, bucket: str = "startup-docs") -> bytes:
    supabase = get_supabase()
    data = supabase.storage.from_(bucket).download(path)

    if data is None:
        raise ValueError(f"Storage download returned None for path={path}")

    if isinstance(data, bytes):
        return data

    # bazı sürümlerde bytearray dönebilir
    if isinstance(data, bytearray):
        return bytes(data)

    raise TypeError(f"Unexpected storage download type: {type(data)}")