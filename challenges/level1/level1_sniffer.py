import socket

UDP_IP = "0.0.0.0"
UDP_PORT = 9999

sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
sock.bind((UDP_IP, UDP_PORT))

print(f"Listening on port {UDP_PORT}.\n")

while True:
    data, addr = sock.recvfrom(1024)

    print(f"Packet caught from {addr[0]}:")

    if len(data) >= 9:
        mac_address = data[0:6]
        gatt_uuid = data[6:8]
        glucose_value = data[8]

        target_mac = bytes([0xAA, 0xBB, 0xCC, 0xDD, 0xEE, 0xFF])
        target_uuid = bytes([0x2A, 0x18])

        if mac_address == target_mac and gatt_uuid == target_uuid:
            if glucose_value > 0:
                print(f"Intercepted Glucose Value: {glucose_value} mg/dL")
                print(f"Raw hex bytes: {data.hex()}")
            else:
                print(f"BLE noise from unknown MAC: {mac_address.hex(':')}")