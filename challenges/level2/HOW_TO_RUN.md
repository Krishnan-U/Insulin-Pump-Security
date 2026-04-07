## Level 2 How To Run

1. Start the environment from the repository root:

```bash
docker compose up --build
```

2. Keep this terminal running so backend/frontend services stay up.

3. Open `http://localhost:8080` in your browser, then click **Level 2 - Medium**.

```text
http://localhost:8080
```

4. Open a second terminal (in the repository root), then open a shell in the attacker container:

```bash
docker exec -it scapy-container bash
```

5. Run the Level 2 injector from inside the attacker container:

```bash
python /challenges/level2/level2_injector.py
```
