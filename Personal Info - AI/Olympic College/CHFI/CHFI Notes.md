# Notes

## AC DC

- What are the five flexible single-master operations (FSMO) roles for the "forest roof domain controller" in   a Microsoft Active Directory
### Forest Wide Roles are 
- Schema Master 
- Domain Naming Master
### Domain Wide Roles are


netdom query FSMO
dcdiag /fix


### Clear out Event Logs Windows
1. powershell
2. wevtutil el | ForEach-Object {wevtutil cl "$_"} 

### Time

- netdom /query FSMO  

- net stop w32time  

- w32tm /config /syncfromflags:manual /manualpeerlist:”0.pool.ntp.org, -   1.pool.ntp.org, 2.pool.ntp.org”  
- w32tm.exe /config /syncfromflags
- /manualpeerlist:”0.pool.ntp.org”
- w32tm /config /reliable:yes  
- net start w32time  
- w32tm /query /configuration

# Module 1: Part 2 of 4
- BlackArchLinux - setup
# Module 1: Cybersecurity Essentials - Part 3 of 4
-  MacOS = explains how to install homebrew to get the OS to work.
- Windows Server Install


2/4/06
# Disscussion 
Chapter 6
cd TMp
net user
net user User1 Password1 /add
net user User1 /expires:never
localgroup Administrators
net localgroup Administrators User1 /add
net localgroup Administrators

#### Group Policy Password

gpedit  /force
gpudate  /force
gpedit.msc 
secpol.msc =

Creating 6 users in windows 11 edu
user 1 password = Password1
user2 password = monkey
user3 password = qwerty
user4 password = secret
user5 password = 123345 
user6 password = iloveyou


create user in blackarch
- useradd -m -s /bin/bash user1
- passwd user1 = to add password to a user
- su - = switch to user
- tail  /etc/passwd
- cd /home
- ls -lh = check users
- echo $Shell
#### Kali Linux

- adduser = 
- tail -n

# 2/13/2025


### using Kali Linux Rolling edition
- 2/11/2025 - showed how to install kali linux rolling edition
- MacOS - install VMWare tools -watch todays lecture - for the todo
- MacOS - Homebrew has to be installed
- Snort, suricata
- Learning how to use regular expressions in Linux terminal
- Cheat Sheet  website -cheatography
- netfiltering, iptables, ipfilters,ufw status, packet filtering,





# Important Notes to Check

- Module 1: Part 2 of 4 - Black Arch Installer, Hard Drive Setup > Partitions, Kali Linux Rolling download, 
- Module 1: Part 3 of 4 - Kali Linux Rolling Edition, 
- Module 1: Part 4 of 4 - Windows Server 2025 Datacenter(CIS 249) applying computer settings, CAINE 13.0 getting things ready for you, Updating help for module dism ???, Homebrew collects anonymous analytics, 
- Module 2: 1 of 2: CAINE 13.O - setup, Adjust how often this is run with Homebrew_Auto Update Secs, Hash- mode, 
- Module 2: 2 of 2: Kali Linux Rolling Edition, Windows 1 education snapshot, BlackArch Linux, macos sequoia, setting up a computer forensics lab,

- Module 3: 1 of 2: Kali Linux Rolling Edition, Disk Interfaces, Data Center  
- Module 2: Computer Forensics 2 of 2: Alot of stuff
- Module 4: Defeating Anti-forenesics - Part 1 of 2 - Watch over
- Module 4: Defeating Anti-forenesics - Part 2 of 2 - 
- packet filters, ip filters, tor browser, 


## Module ??


Windows Command

- openfiles /query =
- dir = list directory
- /? = shows other configs and -switches for a command
- diskmgmt.msc = 


Linux Command

- mkfs -t msdos/dev/fdo
- mount = mount HD







# 2/25/2026



Tail - htt-s://tails.net/

UnetBootIn
Belena Etcher
Rufus

c:\Tmp> diskpart.exe

### CIA
[http://ciadotgov4sjwlzihbbgxnqg3xiyrg7so2r2o3lt5wz5ypk4sxyjstad.onion/](http://ciadotgov4sjwlzihbbgxnqg3xiyrg7so2r2o3lt5wz5ypk4sxyjstad.onion/)

#### tor something 
[http://5wvugn3zqfbianszhldcqz2u7ulj3xex6i3ha3c5znpgdcnqzn24nnid.onion/](http://5wvugn3zqfbianszhldcqz2u7ulj3xex6i3ha3c5znpgdcnqzn24nnid.onion/)


#### North Korea


[https://www.piie.com/blogs/north-korea-witness-transformation/north-korean-websites-complete-list](https://www.piie.com/blogs/north-korea-witness-transformation/north-korean-websites-complete-list)

#### Proton Mail
[https://protonmailrmez3lotccipshtkleegetolb73fuirgj7r4o4vfu7ozyd.onion/](https://protonmailrmez3lotccipshtkleegetolb73fuirgj7r4o4vfu7ozyd.onion/)


#### TorFlow
[https://torflow.uncharted.software/#?ML=-90.5712890625,37.50972584293751,5](https://torflow.uncharted.software/#?ML=-90.5712890625,37.50972584293751,5)

#### Ahmia
Ahmia - [http://juhanurmihxlp77nkq76byazcldy2hlmovfu2epvl5ankdibsot4csyd.onion/](http://juhanurmihxlp77nkq76byazcldy2hlmovfu2epvl5ankdibsot4csyd.onion/)

#### Whistleblower News
[https://ej3kv4ebuugcmuwxctx5ic7zxh73rnxt42soi3tdneu2c2em55thufqd.onion/](https://ej3kv4ebuugcmuwxctx5ic7zxh73rnxt42soi3tdneu2c2em55thufqd.onion/)

#### DuckDuckGo Security Focus Meta Search Engine
[https://duckduckgogg42xjoc72x3sjasowoarfbgcmvfimaftt6twagswzczad.onion/html/](https://duckduckgogg42xjoc72x3sjasowoarfbgcmvfimaftt6twagswzczad.onion/html/)



**dd if=/dev/fmem of=/home/james/ubuntu_local_ram.dd bs=1MB**


# 2/27/2025

Tools

Magnet aziom cloud
cellebrite cloud analyzer
oxygen forensic cloud extractor
encase forensic (cloud modules)
accessdata ftk (forensic toolkit) 
tsk
autospy
belkasoft evidence center x

htcia
fastpeoplesearch.com


128   64   32   16   8   4   2   1


# 3/4/2025

Trac Labs OSINT - TRACELABS.ORG



Seth Morgan
360-473-2011


# CHFI 3/13/2025

#### CHFI Alt. Final link in under Module tab in canvas

