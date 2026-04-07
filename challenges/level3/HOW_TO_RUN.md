## Level 3 How To Run

1. Start the environment from the repository root:

```bash
docker compose up --build
```

2. Keep this terminal running so backend/frontend services stay up.

3. Open `http://localhost:8080` in your browser, then click **Level 3 - Hard**.

```text
http://localhost:8080
```

4. Open a second terminal (in the repository root), then open a shell in the attacker container:

```bash
docker exec -it scapy-container bash
```

5. From inside the attacker container, run the Level 2 injector as a negative test:

```bash
python /challenges/level2/level2_injector.py
```

6. Verify Level 3 rejects spoofed packets in backend logs with this exact message:

```text
[CTF L3] Rejected: L3 packet incorrect length (expected 41 bytes)
```
