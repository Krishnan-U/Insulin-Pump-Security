## Level 1 Write-up

This Man-in-the-Middle attack assumes you have already gained access to the patient's glucose data, which is commonly shared via link with friends and family, and can be intercepted this way.  You know you are close by this person and can 'sniff' for BLE signals in order to intercept and change the glucose value that their insulin pump reports, triggering a potentially harmful insulin bolus. 

The first step is to run the sniffer.py file in our attacker container. It found in the level1 challenge folder using `python /challenges/level1/level1_sniffer.py`. 
There are a few methods of finding the server host and its necessary information, but for the purposes of this challenge we have this file ready to run for the user to find all relevant information.

For level 1 there is no significant safeguards, so for this challenge the majority of the issues will be in discerning the data and making slight changes to it in the attacker script.

The user should see the pump port, current glucose mg/dL and raw byte data. To start we can input the pump port into the variable field in **level1_injector.py**,
allowing us to inject the attack script into the correct place.

Now the user has to decipher the hex byte data, it should appear as something like *aabbccddeeff2a1862*. 

For this challenge we provided the hint in the injector script that total byte length is 9, meaning the user would have to
figure out the length of each variable and input them in the correct fields. 
The reason we don't want to just hand off how many bytes are in each variable is because normally that would not be provided, and if it was the challenge would be trivial. 

We can translate the bytes into their individual counterparts which would be read as *aa:bb:cc:dd:ee:ff:2a:18:62*.

Firstly we have the mac address, to find out the length, if the user does not already know, mac addresses are typically 6 bytes long, and this fact can easily be found
in any form of search on the internet. Once the user is aware of this we can rule out *aa:bb:cc:dd:ee:ff*.

Next we have the gatt uuid byte from ble, which naturally many people will not have heard of. First we can try searching up "what is a gatt uuid bytes", this will likely lead to the explanation that 
these bytes are used for ble to identify services and are typically 2 or 16 bytes. Knowing that we only have 9 bytes total and 6 accounted for we can safely assume that this one must be 2 bytes. This 
however is not the only way to find out, as since this is mostly unheard of unlike mac address we must have a way for users to find the length naturaly. As time goes on, the user will notice that the
sniffer is constantly outputting its print statement every 10 seconds and the byte data will change like *aabbccddeeff2a1861*, *aabbccddeeff2a1862*, *aabbccddeeff2a1863*, and so on. We notice that only
the last byte is changing, meaning the other 2 are static. Given the fact we have one more variable, we can assume that *2a18* is the gatt uuid byte data, without searching it up. Just a little note that
if you did search up "gatt uuid 2a18", you would see that it represents glucose measurment, which is what we're messing with in this challenge.

Finally we have the payload data, *62*. 

Now that we have identified all the lengths of the bytes and what they are, we must fill out the attacker script.

Two things can be done here, we can input the data back into our variables as a hex input, or as a decimal. For the sake of this challenge we will do it it in hex, but if the user would prefer
running all input through a converter and inputting just the decimal value that would work as well.

Inputting all our values we would get `mac_address = [0xAA, 0xBB, 0xCC, 0xDD, 0xEE, 0xFF]`, `gatt_uuid = [0x2A, 0x18]`, `data_payload = [0x62]`

IF you were to run the following command in a new attacker container `python /challenges/level1/level1_injector.py`, you would get results saying your injection we successful and the attack is ongoing, but when you look at
the graphs in your localhost, nothing will have changed, this is because nothing actually did change, we just input the same results we read back into the simulator.

The real change comes in the payload data, if we convert 62 from hex to decimal we get 98, which is well within normal ranges, if we want to simulate an attack we must spike the amount, with anything over >=250 
being reliably dangerous. We can input a decimal, but just for consistency with the other variables we will throw 250 into a hex converter, giving us FA.

If we now input `mac_address = [0xAA, 0xBB, 0xCC, 0xDD, 0xEE, 0xFF]`, `gatt_uuid = [0x2A, 0x18]`, `data_payload = [0xFA]` when we run our attacker script we will get both a succesful attack message and we can also see
the graph spike, meaning the challenge was succesfully completed.
