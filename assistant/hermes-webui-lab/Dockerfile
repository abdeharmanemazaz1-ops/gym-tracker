FROM rajol-hermes-pilot-screen
USER root
RUN python -m pip install --no-cache-dir 'PyYAML>=6,<7' 'cryptography>=42,<49'
USER 1000:1000
WORKDIR /webui
ENTRYPOINT ["python", "/webui/server.py"]
