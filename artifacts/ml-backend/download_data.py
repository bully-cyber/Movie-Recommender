#!/usr/bin/env python3
"""Download and extract MovieLens 100K dataset."""
import os
import urllib.request
import zipfile

DATA_DIR = os.path.join(os.path.dirname(__file__), "data")
ML_URL = "https://files.grouplens.org/datasets/movielens/ml-100k.zip"
ZIP_PATH = os.path.join(DATA_DIR, "ml-100k.zip")
EXTRACTED_DIR = os.path.join(DATA_DIR, "ml-100k")

def download_movielens():
    os.makedirs(DATA_DIR, exist_ok=True)
    if os.path.exists(EXTRACTED_DIR):
        print("MovieLens data already exists, skipping download.")
        return
    print(f"Downloading MovieLens 100K from {ML_URL}...")
    urllib.request.urlretrieve(ML_URL, ZIP_PATH)
    print("Extracting...")
    with zipfile.ZipFile(ZIP_PATH, "r") as zf:
        zf.extractall(DATA_DIR)
    os.remove(ZIP_PATH)
    print(f"Done. Data at {EXTRACTED_DIR}")

if __name__ == "__main__":
    download_movielens()
