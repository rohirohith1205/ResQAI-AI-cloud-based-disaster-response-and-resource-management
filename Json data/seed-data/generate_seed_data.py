import json, random, datetime, os
random.seed(2026)
OUT = "/mnt/user-data/outputs/seed-data"

# (state, region, [(city, lat, lon, [alt names])])
D = [
("Uttar Pradesh","Northern India",[("Lucknow",26.8467,80.9462,[]),("Kanpur",26.4499,80.3319,["Cawnpore"]),("Agra",27.1767,78.0081,[]),("Varanasi",25.3176,82.9739,["Benares","Banaras"]),("Prayagraj",25.4358,81.8463,["Allahabad"]),("Meerut",28.9845,77.7064,[]),("Ghaziabad",28.6692,77.4538,[]),("Noida",28.5355,77.3910,["Gautam Buddh Nagar"]),("Aligarh",27.8974,78.0880,[]),("Bareilly",28.3670,79.4304,[])]),
("Haryana","Northern India",[("Gurugram",28.4595,77.0266,["Gurgaon"]),("Faridabad",28.4089,77.3178,[]),("Panipat",29.3909,76.9635,[]),("Ambala",30.3782,76.7767,[]),("Hisar",29.1492,75.7217,[])]),
("Punjab","Northern India",[("Amritsar",31.6340,74.8723,[]),("Ludhiana",30.9010,75.8573,[]),("Jalandhar",31.3260,75.5762,["Jullundur"]),("Patiala",30.3398,76.3869,[]),("Bathinda",30.2110,74.9455,["Bhatinda"])]),
("Himachal Pradesh","Northern India",[("Shimla",31.1048,77.1734,["Simla"]),("Dharamshala",32.2190,76.3234,["Dharamsala"]),("Solan",30.9045,77.0967,[]),("Mandi",31.7088,76.9320,[]),("Kullu",31.9592,77.1089,["Kulu"])]),
("Jammu and Kashmir","Northern India",[("Srinagar",34.0837,74.7973,[]),("Jammu",32.7266,74.8570,[]),("Anantnag",33.7311,75.1487,[]),("Baramulla",34.2090,74.3429,["Varmul"]),("Udhampur",32.9160,75.1416,[])]),
("Uttarakhand","Northern India",[("Dehradun",30.3165,78.0322,["Dehra Dun"]),("Haridwar",29.9457,78.1642,[]),("Rishikesh",30.0869,78.2676,[]),("Haldwani",29.2183,79.5130,[]),("Nainital",29.3919,79.4542,[])]),
("Delhi","Northern India",[("Delhi",28.6139,77.2090,["New Delhi","NCT of Delhi"])]),
("Rajasthan","Western India",[("Jaipur",26.9124,75.7873,[]),("Udaipur",24.5854,73.7125,[]),("Jodhpur",26.2389,73.0243,[]),("Kota",25.2138,75.8648,[]),("Ajmer",26.4499,74.6399,[])]),
("Gujarat","Western India",[("Ahmedabad",23.0225,72.5714,[]),("Surat",21.1702,72.8311,[]),("Vadodara",22.3072,73.1812,["Baroda"]),("Rajkot",22.3039,70.8022,[]),("Bhavnagar",21.7645,72.1519,[])]),
("Maharashtra","Western India",[("Mumbai",19.0760,72.8777,["Bombay"]),("Pune",18.5204,73.8567,["Poona"]),("Nagpur",21.1458,79.0882,[]),("Nashik",19.9975,73.7898,["Nasik"]),("Thane",19.2183,72.9781,["Thana"])]),
("Goa","Western India",[("Panaji",15.4909,73.8278,["Panjim"]),("Margao",15.2832,73.9862,["Madgaon"]),("Vasco da Gama",15.3982,73.8113,["Vasco"])]),
("Karnataka","Southern India",[("Bengaluru",12.9716,77.5946,["Bangalore"]),("Mysuru",12.2958,76.6394,["Mysore"]),("Mangaluru",12.9141,74.8560,["Mangalore"]),("Hubballi",15.3647,75.1240,["Hubli"]),("Belagavi",15.8497,74.4977,["Belgaum"])]),
("Tamil Nadu","Southern India",[("Chennai",13.0827,80.2707,["Madras"]),("Madurai",9.9252,78.1198,[]),("Coimbatore",11.0168,76.9558,["Kovai"]),("Tiruchirappalli",10.7905,78.7047,["Trichy","Tiruchi"]),("Salem",11.6643,78.1460,[])]),
("Kerala","Southern India",[("Kochi",9.9312,76.2673,["Cochin"]),("Thiruvananthapuram",8.5241,76.9366,["Trivandrum"]),("Kozhikode",11.2588,75.7804,["Calicut"]),("Kollam",8.8932,76.6141,["Quilon"]),("Thrissur",10.5276,76.2144,["Trichur"])]),
("Andhra Pradesh","Southern India",[("Visakhapatnam",17.6868,83.2185,["Vizag"]),("Vijayawada",16.5062,80.6480,[]),("Guntur",16.3067,80.4365,[]),("Tirupati",13.6288,79.4192,[]),("Kurnool",15.8281,78.0373,[])]),
("Telangana","Southern India",[("Hyderabad",17.3850,78.4867,[]),("Warangal",17.9689,79.5941,[]),("Nizamabad",18.6725,78.0941,[]),("Karimnagar",18.4386,79.1288,[]),("Khammam",17.2473,80.1514,[])]),
("West Bengal","Eastern India",[("Kolkata",22.5726,88.3639,["Calcutta"]),("Howrah",22.5958,88.2636,["Haora"]),("Durgapur",23.5204,87.3119,[]),("Siliguri",26.7271,88.3953,[]),("Asansol",23.6739,86.9524,[])]),
("Bihar","Eastern India",[("Patna",25.5941,85.1376,[]),("Gaya",24.7914,85.0002,[]),("Bhagalpur",25.2425,86.9842,[]),("Muzaffarpur",26.1209,85.3647,[]),("Purnia",25.7771,87.4753,["Purnea"])]),
("Odisha","Eastern India",[("Bhubaneswar",20.2961,85.8245,[]),("Cuttack",20.4625,85.8830,[]),("Rourkela",22.2604,84.8536,[]),("Puri",19.8135,85.8312,[]),("Sambalpur",21.4669,83.9812,[])]),
("Jharkhand","Eastern India",[("Ranchi",23.3441,85.3096,[]),("Jamshedpur",22.8046,86.2029,[]),("Dhanbad",23.7957,86.4304,[]),("Bokaro",23.6693,86.1511,["Bokaro Steel City"]),("Hazaribagh",23.9925,85.3637,[])]),
("Madhya Pradesh","Central India",[("Bhopal",23.2599,77.4126,[]),("Indore",22.7196,75.8577,[]),("Gwalior",26.2183,78.1828,[]),("Jabalpur",23.1815,79.9864,[]),("Ujjain",23.1765,75.7885,[])]),
("Chhattisgarh","Central India",[("Raipur",21.2514,81.6296,[]),("Bilaspur",22.0797,82.1409,[]),("Durg",21.1904,81.2849,[]),("Bhilai",21.2094,81.3784,[]),("Korba",22.3595,82.7501,[])]),
("Assam","North-Eastern India",[("Guwahati",26.1445,91.7362,["Gauhati"]),("Dibrugarh",27.4728,94.9120,[]),("Silchar",24.8333,92.7789,[]),("Jorhat",26.7509,94.2037,[]),("Tezpur",26.6528,92.7926,[])]),
("Arunachal Pradesh","North-Eastern India",[("Itanagar",27.0844,93.6053,[]),("Pasighat",28.0660,95.3260,[]),("Tawang",27.5860,91.8594,[]),("Ziro",27.5450,93.8300,[])]),
("Nagaland","North-Eastern India",[("Kohima",25.6751,94.1086,[]),("Dimapur",25.9042,93.7266,[]),("Mokokchung",26.3220,94.5150,[])]),
("Manipur","North-Eastern India",[("Imphal",24.8170,93.9368,[]),("Thoubal",24.6340,94.0100,[]),("Churachandpur",24.3333,93.6833,[])]),
("Mizoram","North-Eastern India",[("Aizawl",23.7271,92.7176,[]),("Lunglei",22.8880,92.7340,[]),("Champhai",23.4570,93.3280,[])]),
("Tripura","North-Eastern India",[("Agartala",23.8315,91.2868,[]),("Udaipur",23.5330,91.4850,[]),("Kailasahar",24.3320,92.0050,[])]),
("Meghalaya","North-Eastern India",[("Shillong",25.5788,91.8933,[]),("Tura",25.5140,90.2020,[]),("Jowai",25.4500,92.2000,[])]),
("Sikkim","North-Eastern India",[("Gangtok",27.3389,88.6065,[]),("Namchi",27.1670,88.3640,[]),("Geyzing",27.2870,88.2530,["Gyalshing"])]),
("Andaman and Nicobar Islands","Union Territories",[("Port Blair",11.6234,92.7265,["Sri Vijaya Puram"]),("Diglipur",13.2670,92.9830,[]),("Car Nicobar",9.1520,92.7600,[])]),
("Chandigarh","Union Territories",[("Chandigarh",30.7333,76.7794,[])]),
("Dadra and Nagar Haveli and Daman and Diu","Union Territories",[("Silvassa",20.2766,73.0169,[]),("Daman",20.3974,72.8328,[]),("Diu",20.7144,70.9874,[])]),
("Lakshadweep","Union Territories",[("Kavaratti",10.5626,72.6369,[]),("Minicoy",8.2800,73.0480,[]),("Agatti",10.8570,72.1760,[])]),
("Puducherry","Union Territories",[("Puducherry",11.9416,79.8083,["Pondicherry"]),("Karaikal",10.9254,79.8380,[]),("Mahe",11.7010,75.5360,["Mayyazhi"]),("Yanam",16.7330,82.2170,["Yanaon"])]),
("Ladakh","Union Territories",[("Leh",34.1526,77.5770,[]),("Kargil",34.5539,76.1349,[])]),
]

BIG = {"Delhi","Mumbai","Bengaluru","Chennai","Kolkata","Hyderabad","Pune","Ahmedabad","Lucknow","Jaipur","Patna","Bhopal","Surat","Nagpur","Kanpur","Indore"}
SMALL_STATES = {"Arunachal Pradesh","Nagaland","Manipur","Mizoram","Tripura","Meghalaya","Sikkim","Andaman and Nicobar Islands","Lakshadweep","Ladakh","Dadra and Nagar Haveli and Daman and Diu"}
SMALL_CITIES = {"Kullu","Mandi","Nainital","Solan","Udhampur","Anantnag","Baramulla","Rishikesh","Mahe","Yanam","Karaikal","Geyzing","Tawang","Ziro"}
MOUNTAIN = {"Himachal Pradesh","Jammu and Kashmir","Uttarakhand","Sikkim","Arunachal Pradesh","Ladakh","Meghalaya","Nagaland","Manipur","Mizoram"}
COASTAL = {"Mumbai","Chennai","Kolkata","Kochi","Thiruvananthapuram","Kozhikode","Kollam","Visakhapatnam","Mangaluru","Puri","Panaji","Margao","Vasco da Gama","Surat","Puducherry","Karaikal","Mahe","Yanam","Daman","Diu","Thane","Bhavnagar","Vijayawada"}
ISLANDS = {"Port Blair","Diglipur","Car Nicobar","Kavaratti","Minicoy","Agatti"}
FLOOD = {"Patna","Guwahati","Dibrugarh","Muzaffarpur","Bhagalpur","Purnia","Silchar","Jorhat","Tezpur","Gaya","Howrah","Kolkata","Cuttack","Varanasi","Prayagraj","Lucknow","Siliguri"}

def tier(c, st):
    if c in BIG: return "big"
    if st in SMALL_STATES or c in SMALL_CITIES: return "small"
    return "mid"

# count labels to disambiguate duplicates (Udaipur)
from collections import Counter
cnt = Counter(c for _,_,L in D for c,*_ in L)

cities=[]; cid=0
for st,reg,L in D:
    for c,la,lo,alt in L:
        cid+=1
        label = f"{c} ({st})" if cnt[c]>1 else c
        cities.append(dict(id=cid,city=c,state=st,region=reg,country="India",latitude=la,longitude=lo,alternateNames=alt,_label=label,_tier=tier(c,st)))

def jitter(city, used, spread=None):
    sp = spread or (0.045 if city["_tier"]=="big" else 0.03 if city["_tier"]=="mid" else 0.015)
    if city["city"] in ISLANDS or city["city"]=="Minicoy": sp=0.008
    while True:
        la = round(city["latitude"]+random.uniform(-sp,sp),6)
        lo = round(city["longitude"]+random.uniform(-sp,sp)*1.0,6)
        if (la,lo) not in used:
            used.add((la,lo)); return la,lo

def addr(city,i,kind):
    roads=["Demo Main Road","Sample Civic Avenue","Test Layout Road","Synthetic Station Road","Mock Ring Road","Placeholder Nagar Road"]
    return f"{random.randint(1,199)}, {random.choice(roads)}, {city['city']}, {city['state']}, India"

def tsplit(city, big, mid, small):
    return {"big":big,"mid":mid,"small":small}[city["_tier"]]

used=set()
hospitals=[];shelters=[];teams=[];fires=[];whs=[]
hid=sid=tid=fid=wid=0
for c in cities:
    n = 3 if c["city"] in BIG else 2
    lab=c["_label"]
    # hospitals
    for i in range(1,n+1):
        hid+=1
        lo,hi = tsplit(c,(300,1200),(120,500),(30,150))
        if c["city"] in ISLANDS: lo,hi=20,80
        total=random.randint(lo,hi)//5*5 or 5
        r=random.random()
        if r<0.10: avail=random.randint(0,max(1,int(total*0.04)))
        elif r<0.30: avail=random.randint(int(total*0.05),int(total*0.15))
        else: avail=random.randint(int(total*0.15),int(total*0.60))
        avail=min(avail,total)
        status="AT_CAPACITY" if avail<=total*0.05 else ("LIMITED" if avail<=total*0.15 else "OPERATIONAL")
        la,lo_=jitter(c,used)
        hospitals.append(dict(id=hid,name=f"Demo Hospital {i:02d} - {lab}",cityId=c["id"],city=c["city"],state=c["state"],latitude=la,longitude=lo_,address=addr(c,i,"h"),totalBeds=total,availableBeds=avail,emergencyAvailable=random.random()<0.9,ambulanceAvailable=random.random()<0.85,status=status))
    # shelters
    for i in range(1,n+1):
        sid+=1
        lo,hi=tsplit(c,(800,5000),(300,2000),(100,600))
        cap=random.randint(lo,hi)//10*10
        r=random.random()
        if r<0.05: occ=cap
        elif r<0.20: occ=int(cap*random.uniform(0.90,0.99))
        elif r<0.45: occ=int(cap*random.uniform(0.55,0.89))
        else: occ=int(cap*random.uniform(0.0,0.5))
        avail=cap-occ
        status="FULL" if avail==0 else ("NEARLY_FULL" if occ>=cap*0.9 else "OPEN")
        fac=random.sample(["Drinking Water","Toilets","Medical Aid","Kitchen","Electricity","Sleeping Area","Child Care","Accessible Facilities","Power Backup","Wi-Fi"],random.randint(4,7))
        la,lo_=jitter(c,used)
        shelters.append(dict(id=sid,name=f"Demo Shelter {i:02d} - {lab}",cityId=c["id"],city=c["city"],state=c["state"],latitude=la,longitude=lo_,address=addr(c,i,"s"),capacity=cap,currentOccupancy=occ,availableCapacity=avail,facilities=fac,status=status))
    # rescue teams
    for i in range(1,n+1):
        tid+=1
        if c["city"] in ISLANDS or (c["city"] in COASTAL and i==2): ttypes=["Coastal and Marine Rescue","Water Rescue"]
        elif c["state"] in MOUNTAIN: ttypes=["Mountain Rescue","Urban Search and Rescue","Medical Response"]
        elif c["city"] in FLOOD: ttypes=["Flood Rescue","Urban Search and Rescue","Medical Response"]
        else: ttypes=["Urban Search and Rescue","Medical Response","Flood Rescue","Fire and Rescue"]
        tt=ttypes[(i-1)%len(ttypes)]
        eq={"Mountain Rescue":["Climbing Ropes","Stretchers","Thermal Blankets","Satellite Radio","Avalanche Probes"],
            "Flood Rescue":["Inflatable Boats","Life Jackets","Throw Ropes","Water Pumps","Floodlights"],
            "Coastal and Marine Rescue":["Rescue Boats","Life Rafts","Life Jackets","Marine Radio","Diving Kits"],
            "Water Rescue":["Rescue Boats","Life Jackets","Throw Ropes","Diving Kits"],
            "Urban Search and Rescue":["Hydraulic Cutters","Concrete Breakers","Thermal Camera","Search Cameras","Stretchers"],
            "Medical Response":["Trauma Kits","Oxygen Cylinders","Portable Defibrillator","Stretchers","Triage Tags"],
            "Fire and Rescue":["Breathing Apparatus","Hydraulic Cutters","Fire Blankets","Ladders","Thermal Camera"]}[tt]
        size=random.randint(*tsplit(c,(25,60),(18,45),(10,30)))
        r=random.random()
        avail=0 if r<0.10 else (random.randint(1,max(1,size//3)) if r<0.30 else random.randint(size//2,size))
        avail=min(avail,size)
        st_="DEPLOYED" if avail==0 else ("PARTIALLY_AVAILABLE" if avail<size*0.6 else "AVAILABLE")
        la,lo_=jitter(c,used)
        teams.append(dict(id=tid,name=f"Demo Rescue Team {i:02d} - {lab}",cityId=c["id"],city=c["city"],state=c["state"],latitude=la,longitude=lo_,teamType=tt,teamSize=size,availableMembers=avail,equipment=random.sample(eq,random.randint(3,len(eq))),availabilityStatus=st_))
    # fire stations
    for i in range(1,n+1):
        fid+=1
        eng=random.randint(*tsplit(c,(6,14),(4,9),(2,5)))
        r=random.random()
        av=0 if r<0.06 else (random.randint(1,max(1,eng//3)) if r<0.25 else random.randint(max(1,eng//2),eng))
        av=min(av,eng)
        pers=eng*random.randint(5,8)
        status="LIMITED" if av<=eng*0.3 else "OPERATIONAL"
        la,lo_=jitter(c,used)
        fires.append(dict(id=fid,name=f"Demo Fire Station {i:02d} - {lab}",cityId=c["id"],city=c["city"],state=c["state"],latitude=la,longitude=lo_,address=addr(c,i,"f"),fireEngines=eng,availableFireEngines=av,personnelCount=pers,status=status))
    # warehouses
    for i in range(1,(2 if c["city"] in BIG else 1)+1):
        wid+=1
        la,lo_=jitter(c,used)
        whs.append(dict(id=wid,name=f"Demo Warehouse {i:02d} - {lab}",cityId=c["id"],city=c["city"],state=c["state"],latitude=la,longitude=lo_,address=addr(c,i,"w"),status="ACTIVE"))

resources=[
 dict(id=1,name="Drinking Water",category="WATER",unit="litres",description="Packaged potable drinking water for relief distribution"),
 dict(id=2,name="Food Packets",category="FOOD",unit="packets",description="Ready-to-eat dry ration packets for one person per day"),
 dict(id=3,name="Medical Kits",category="MEDICAL",unit="kits",description="Bulk medical supply kits with essential medicines and consumables"),
 dict(id=4,name="Blankets",category="SHELTER_RELIEF",unit="pieces",description="Thermal and woollen relief blankets"),
 dict(id=5,name="Tents",category="SHELTER_RELIEF",unit="units",description="Family-sized emergency relief tents"),
 dict(id=6,name="First-Aid Kits",category="MEDICAL",unit="kits",description="Portable first-aid kits for field teams and households"),
]
base={1:(20000,120000),2:(5000,40000),3:(300,2500),4:(1000,12000),5:(100,1200),6:(300,3000)}
mult={"big":1.0,"mid":0.6,"small":0.3}
# pick low-stock warehouses
low=set(random.sample([w["id"] for w in whs],14))
cityby={c["id"]:c for c in cities}
now=datetime.datetime(2026,10,24,6,0,0)
stock=[];kid=0
for w in whs:
    t=mult[cityby[w["cityId"]]["_tier"]]
    for r in resources:
        kid+=1
        lo,hi=base[r["id"]]
        total=int(random.randint(lo,hi)*t)//10*10 or 10
        if w["id"] in low and random.random()<0.7:
            res=int(total*random.uniform(0.15,0.25)); asg=int(total*random.uniform(0.55,0.68))
        else:
            res=int(total*random.uniform(0.03,0.12)); asg=int(total*random.uniform(0.05,0.20))
        stock.append(dict(id=kid,warehouseId=w["id"],resourceId=r["id"],totalQuantity=total,reservedQuantity=res,assignedQuantity=asg,availableQuantity=total-res-asg,lastUpdated=(now-datetime.timedelta(minutes=random.randint(0,2880))).strftime("%Y-%m-%dT%H:%M:%SZ")))

for c in cities:
    c.pop("_label");c.pop("_tier")
files={"cities":cities,"hospitals":hospitals,"shelters":shelters,"rescue_teams":teams,"warehouses":whs,"resources":resources,"warehouse_stock":stock,"fire_stations":fires}
for k,v in files.items():
    with open(f"{OUT}/{k}.json","w",encoding="utf-8") as f: json.dump(v,f,indent=2,ensure_ascii=False)
print({k:len(v) for k,v in files.items()})
