#The goal is to spike the glucose levels of the insulin pump
#This challenge can be solved by filling each empty variable with the correct input

import socket
import time

PUMP_IP = "127.0.0.1"
PUMP_PORT = 

sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)

#Hint: The total byte length of all variables is 9

mac_address = []
gatt_uuid = []
data_payload = []

ble_frame = bytearray(mac_address + gatt_uuid + data_payload)

print(f"[Level 1] Sustained attack started on {PUMP_IP}:{PUMP_PORT}...")
print(f"[Level 1] Full frame ({len(ble_frame)} bytes): {ble_frame.hex()}")

try:
    while True:
        sock.sendto(ble_frame, (PUMP_IP, PUMP_PORT))
        print(f"[Level 1] Sent spoofed glucose: {data_payload[0]} mg/dL")
        time.sleep(5)
except KeyboardInterrupt:
    print("\n[Level 1] Attack stopped")
