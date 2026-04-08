import socket

UDP_IP = "0.0.0.0"
UDP_PORT = 9999

sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
sock.bind((UDP_IP, UDP_PORT))

print(f"Listening on port {UDP_PORT}.\n")

while True:
    data, addr = sock.recvfrom(1024)

    print(f"\nPacket caught from {addr[0]}:")
    print(f"Raw hex bytes: {data.hex()}") 

    if len(data) < 10:
        print("Checksum not correct")
        continue

    received_checksum = data[9]
    checksum = 0
    for b in data[:9]:
        checksum ^= b

    if checksum != received_checksum:
        print("Rejected (Level 2): Checksum mismatch")
        continue

    mac_address = data[0:6]
    gatt_uuid = data[6:8]
    glucose_value = data[8]

    target_mac = bytes([0xAA, 0xBB, 0xCC, 0xDD, 0xEE, 0xFF])
    target_uuid = bytes([0x2A, 0x18])

    if mac_address == target_mac and gatt_uuid == target_uuid:
        print("Valid Level 2 packet")