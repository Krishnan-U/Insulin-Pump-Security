## Level 2 Write-up

Similar to the last challenge, the first step is to run the sniffer.py file found in the level2 challenge folder using **python /challenges/level2/level2_sniffer.py**. 

For level 2 we have added a safeguard of a checksum to the backend, so simply sending a new payload will not work.

The user should see the pump port, current glucose mg/dL and raw byte data. To start we can input the pump port into the variable field in **level2_injector.py**,
allowing us to inject the attack script into the correct place.

Now the user has to decipher the hex byte data, it should appear as something like *aabbccddeeff2a1862*. 

For this challenge we provided the hint in the injector script that the mac address was 9 bytes, meaning the user would have to
figure out the length of each variable and input them in the correct fields. 
The reason we don't want to just hand off how many bytes are in each variable is because normally that would not be provided, and if it was the challenge would be trivial. 

We can translate the bytes into their individual counterparts which would be read as *aa:bb:cc:dd:ee:ff:2a:18:62*.

Firstly we have the mac address, to find out the length, if the user does not already know, mac addresses are typically 6 bytes long, and this fact can easily be found
in any form of search on the internet. Once the user is aware of this we can rule out *aa:bb:cc:dd:ee:ff*.

Next we have the gatt uuid byte from ble, which naturally many people will not have heard of. First we can try searching up "what is a gatt uuid bytes", this will likely lead to the explanation that 
these bytes are used for ble to identify services and are typically 2 or 16 bytes. Knowing that we only have 9 bytes total and 6 accounted for we can safely assume that this one must be 2 bytes. This 
however is not the only way to find out, as since this is mostly unheard of unlike mac address we must have a way for users to find the length naturaly. As time goes on, the user will notice that the
sniffer is constantly outputting its print statement every 5 seconds and the byte data will change like *aabbccddeeff2a1861*, *aabbccddeeff2a1862*, *aabbccddeeff2a1863*, and so on. We notice that only
the last byte is changing, meaning the other 2 are static. Given the fact we have one more variable, we can assume that *2a18* is the gatt uuid byte data, without searching it up. Just a little note that
if you did search up "gatt uuid 2a18", you would see that it represents glucose measurment, which is what we're messing with in this challenge.

Finally we have the payload data, *62*. 

Now that we have identified all the lengths of the bytes and what they are, we must fill out the attacker script.

Two things can be done here, we can input the data back into our variables as a hex input, or as a decimal. For the sake of this challenge we will do it it in hex, but if the user would prefer
running all input through a converter and inputting just the decimal value that would work as well.

Inputting all our values we would get mac_address = [0xAA, 0xBB, 0xCC, 0xDD, 0xEE, 0xFF], gatt_uuid = [0x2A, 0x18], data_payload = [0x62]

IF you were to run the following command **python /challenges/level2/level2_injector.py**, 