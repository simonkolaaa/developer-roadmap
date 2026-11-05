import os
import zlib
import gzip

dir_path = r"C:\Users\Utente\.gemini\antigravity\conversations"
for filename in os.listdir(dir_path):
    if filename.endswith(".pb"):
        filepath = os.path.join(dir_path, filename)
        with open(filepath, 'rb') as f:
            data = f.read()
        
        # Try gzip
        try:
            decomp = gzip.decompress(data)
            print(f"{filename} is gzip! Decompressed size: {len(decomp)}")
            if b"awwwards" in decomp.lower():
                print(f"  Matches awwwards!")
            continue
        except:
            pass
        
        # Try zlib
        try:
            decomp = zlib.decompress(data)
            print(f"{filename} is zlib! Decompressed size: {len(decomp)}")
            if b"awwwards" in decomp.lower():
                print(f"  Matches awwwards!")
            continue
        except:
            pass
