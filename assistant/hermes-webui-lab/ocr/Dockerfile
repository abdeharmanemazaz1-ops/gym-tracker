FROM rajol-webui-a11y
USER root
RUN apt-get update && apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-eng tesseract-ocr-fra && rm -rf /var/lib/apt/lists/*
COPY patch_capture.py /tmp/patch_capture.py
RUN python /tmp/patch_capture.py && rm /tmp/patch_capture.py
USER 1000:1000
