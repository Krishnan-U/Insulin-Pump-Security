# CSCI 3540U Independent Study Project: Insulin Pump Vulnerabilities

## Student Information

| #  | Full Name            | GitHub Username |
| -- | -------------------- | --------------- |
| 1  | Marian Waffle        | marianwaffle      |
| 2  | Krishnan Uthayashangar       | Krishnan-U       |
| 3  | Mohammed Abdulaziz        | Mohammed-abdulaziz      |
| 4  | Marc Vasile        | Marc-V10       |
| 5  | Dylan Sharon        | Dylan10101023       |

## Project Overview

For this project, we exploit vulnerabilities in an insulin pump simulator. The goal is to demonstrate security weaknesses that connected insulin pumps may have due to wireless communication (Wi-Fi/Bluetooth).

### How we do it

This project uses the LoopInsighT1 insulin pump simulator (available at `lt1.org`) and Scapy-based scripts for packet-level attack testing.

## Setup

To get started with the challenges:
1.  From the repository root, run and wait a couple mins: 
```docker compose up --build```
2.  Keep this terminal running (it shows container logs).
3.  Open a second terminal in the same repository directory.
4.  Go to ```localhost:8080``` in a browser window to access graphs.
5.  In the second terminal, open a shell in the attacker container:
```docker exec -it scapy-container bash```
6.  Use the level-specific `HOW_TO_RUN.md` files in `challenges/level1`, `challenges/level2`, and `challenges/level3` for exact run steps.

## Assignment Folder Structure

This repository follows the course submission layout:

- `challenges/level1` - vulnerable version (no protections)
- `challenges/level2` - partially protected version (bypassable)
- `challenges/level3` - protected version (not vulnerable)
- `writeups/level1` and `writeups/level2` - exploit write-ups
- `writeups/presentation` - presentation assets and/or links

`loopinsight1` contains the shared simulator application used by all challenge levels.

## Challenge Navigation

Each challenge directory includes a `HOW_TO_RUN.md` file with the launch command(s) for that level.

## Challenge 1

Raw UDP, no safeguards. Inject a false glucose reading using Scapy.

Level 1 can be found in /challenges/level1

## Challenge 2

XOR checksum validation. Create a valid script with safeguards in place.

Level 2 can be found in /challenges/level2

## Challenge 3
AES-GCM encryption with replay protection. Scripts can not be injected.

Level 3 can be found in /challenges/level3
