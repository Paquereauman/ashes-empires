
'use strict';
const $=i=>document.getElementById(i),cv=$('c'),mini=$('mini'),mg=mini.getContext('2d');
let g=cv.getContext('2d',{alpha:false});
const N=120,HB=158,PMAX=100,KU=.75,KT=.8,COUL=['#2a7d80','#8f2c3c'],SOMBRE=['#1b5557','#611c28'];
const RES={nour:'Food',bois:'Wood',or:'Gold',pier:'Stone'};
const VISU={viande:'nour',baie:'nour',orge:'nour',roseau:'nour',cuivre:'or',bois:'bois',pierre:'pier',champ:'nour'};
const AGES=['Medieval Age','Renaissance','Age of Revolutions','Industrial Age'],DANS=['the Medieval Age','the Renaissance','the Age of Revolutions','the Industrial Age'];
/* cl = class, am = armor [melee, piercing], bon = bonus damage against a class, pe = piercing attack */
const U={
 batisseur:{nom:'Villager',c:{nour:50},pv:40,v:2.9,dg:3,cad:0.95,po:.8,t:9,cl:'vill',am:[0,0],bon:{bat:3},d:'gathers, builds, repairs'},
 fantassin:{nom:'Swordsman',c:{nour:55,or:20},pv:65,v:2.85,dg:8,cad:0.95,po:.8,t:9,cl:'inf',am:[1,1],bon:{bat:6,pique:4},arme:1,d:'sturdy; demolishes buildings, beats pikemen'},
 piquier:{nom:'Pikeman',c:{nour:35,bois:25},pv:62,v:2.8,dg:4,cad:1.25,po:1.15,t:9,cl:'pique',am:[0,0],bon:{cav:24,bat:1},arme:1,d:'crushes cavalry, weak against the rest'},
 archer:{nom:'Archer',c:{bois:25,or:45},pv:42,v:2.9,dg:6,cad:1,po:5.5,t:12,cl:'arc',am:[0,0],bon:{pique:2,inf:2},pe:1,arme:1,d:'harasses from afar; its arrows can be dodged'},
 frondeur:{nom:'Slinger',c:{nour:25,bois:35},pv:40,v:2.95,dg:3,cad:1.2,po:5,t:10,cl:'arc',am:[0,3],bon:{arc:4,pique:2},pe:1,arme:1,d:'the archer hunter'},
 buffle:{nom:'Light Cavalry',c:{nour:80},pv:85,v:4.9,dg:8,cad:1,po:1,t:13,dur:0.62,cl:'cav',am:[0,2],bon:{vill:3,siege:6,arc:2,moine:6,bat:-4},arme:1,monte:1,d:'fast: archers, siege engines and isolated villagers'},
 chevalier:{nom:'Armored Knight',c:{nour:60,or:75},pv:138,v:4.4,dg:14,cad:0.95,po:1.05,t:16,dur:0.75,age:1,cl:'cav',am:[2,2],bon:{bat:-6},arme:1,monte:1,d:'dominates infantry and archers, fears pikes'},
 belier:{nom:'Battering Ram',c:{bois:160,or:75},pv:200,v:1.75,dg:4,cad:2.2,po:.9,t:20,dur:1.1,age:1,cl:'siege',am:[-3,180],bon:{bat:110},arme:1,engin:1,d:'rips buildings open, immune to arrows'},
 trebuchet:{nom:'Trebuchet',c:{bois:200,or:200},pv:140,v:1.6,dg:60,cad:4,po:16,min:4,t:27,dur:1.7,age:2,cl:'siege',am:[1,140],bon:{bat:140},arme:1,engin:1,d:'razes castles from beyond their arrows\' reach; deploys in 1.7 s'},
 onagre:{nom:'Onager',c:{bois:160,or:135},pv:120,v:1.9,dg:42,cad:3.3,po:8.5,min:2.2,t:23,dur:1.3,ev:.15,age:1,cl:'siege',am:[0,120],bon:{bat:20,siege:15},arme:1,engin:1,d:'its volley of stones crushes tight groups; slow to reload, dodged by spreading out'},
 moine:{nom:'Monk',c:{or:100},pv:35,v:2.6,dg:0,cad:1,po:8,t:14,age:1,cl:'moine',am:[0,0],bon:{},arme:1,foi:1,d:'converts enemies at range in a few seconds, heals nearby allies'},
 eclaireur:{nom:'Scout',c:{nour:80},pv:60,v:5.4,dg:3,cad:1,po:1,t:13,dur:.62,cl:'cav',am:[0,2],bon:{vill:2},arme:1,monte:1,d:'sees far; <b>Follow</b> an animal drives it back toward your Hearth'}};
const CLASSE={vill:'villagers',inf:'infantry',pique:'pikemen',arc:'ranged units',cav:'cavalry',siege:'siege engines',moine:'monks',bat:'buildings'};
const B={
 foyer:{nom:'Hearth',s:4,c:{},pv:2400,am:[3,8],pop:10,vue:12,depot:1,t:60,forme:['batisseur'],h:106,m3:1},
 case_:{nom:'House',s:2,c:{bois:30},pv:350,pop:5,t:14,h:50,m3:1,d:'+5 population'},
 moulin:{nom:'Mill',s:2,c:{bois:100},pv:600,depot:'nour',t:20,h:104,m3:1,d:'food drop-off; your villagers gather food 10% faster'},
 grenier:{nom:'Granary',s:2,c:{bois:80},pv:450,depot:1,t:16,h:56,m3:1,d:'gather drop-off, tools'},
 champ:{nom:'Field',s:3,c:{bois:60},pv:80,t:8,h:14,m3:1,d:'405 food, reseeds itself (9 wood per plot)'},
 cour:{nom:'Barracks',s:3,c:{bois:150},pv:900,t:28,forme:['fantassin','piquier','archer','frondeur','buffle','chevalier'],h:84,m3:1,d:'trains fighters'},
 forge:{nom:'Forge',s:3,c:{bois:150},pv:700,t:22,h:64,m3:1,d:'blades, arrows and armor'},
 tour:{nom:'Watchtower',s:1,c:{bois:40,pier:100},pv:700,am:[2,10],age:1,t:24,h:92,m3:1,d:'shoots arrows',vue:10},
 temple:{nom:'Temple',s:3,c:{bois:150,or:50},pv:900,age:1,t:32,h:100,d:'heals your troops; monk knowledge and choice of a <b>religion</b>',m3:1},
 univ:{nom:'University',s:3,c:{bois:200},pv:1000,age:1,t:32,h:96,m3:1,d:'knowledge and great ideas of each age; heals troops around it'},
 atelier:{nom:'Siege Workshop',s:4,c:{bois:200},pv:900,age:1,t:30,forme:['belier','onagre','trebuchet'],h:74,m3:1,d:'battering rams, onagers and trebuchets'},
 chateau:{nom:'Castle',s:5,c:{pier:450},pv:3000,am:[8,13],age:2,t:60,h:178,d:'volleys of arrows, knights, trebuchets',vue:11,forme:['chevalier','trebuchet'],m3:1},
 eglise:{nom:'Church',s:4,c:{bois:175,or:50},pv:1100,age:1,t:32,h:180,forme:['moine'],m3:1,d:'trains monks who convert the enemy'},
 mur:{nom:'Wall',s:1,c:{pier:5},pv:1500,am:[8,10],t:3,h:50,vue:4,m3:1,d:'drag to draw; corners and towers join up automatically'},
 porte:{nom:'Gate',s:1,lg:4,c:{pier:30,bois:20},pv:2200,am:[7,12],t:16,h:70,vue:7,m3:1,d:'opens for your units; on a moat\'s edge it gets a <b>drawbridge</b>'}};
const TECH={
 bronze:{nom:'Renaissance',b:'foyer',c:{nour:400},t:45,agev:1,d:'knights, towers, university, church, siege workshop<br>and a <b>choice of faith</b> for your people',ic:'age1'},
 fer:{nom:'Age of Revolutions',b:'foyer',c:{nour:600,or:250},t:55,age:1,apres:'bronze',agev:2,d:'<b>choice of government</b>; castle, trebuchets; Enlightenment and Romanticism at the university',ic:'age2'},
 indus:{nom:'Industrial Age',b:'foyer',c:{nour:900,or:500},t:65,age:2,apres:'fer',agev:3,d:'<b>choice of society</b>; steam, steel and railways at the university; apartment blocks',ic:'age3'},
 brouette:{nom:'Wheelbarrow',b:'foyer',c:{nour:150,bois:50},t:30,d:'villagers +10% speed, carry 15',ic:'roue'},
 agraire:{nom:'Agricultural Revolution',b:'foyer',c:{nour:300,or:100},t:40,age:2,apres:'brouette',d:'<b>Revolutions</b>: villagers +10% speed, gathering +15%'},
 manteaux:{nom:'Woven Cloaks',b:'foyer',c:{or:50},t:20,d:'villagers +15 health, +1/+1 armor',ic:'bouclier'},
 haches:{nom:'Sharpened Axes',b:'grenier',c:{nour:100,bois:50},t:22,d:'wood gathered 25% faster',ic:'hache'},
 charrue:{nom:'Heavy Plough',b:'grenier',c:{nour:75,bois:75},t:22,d:'food gathered 25% faster',ic:'champ'},
 pics:{nom:'Mine Picks',b:'grenier',c:{nour:100,bois:75},t:24,d:'gold and stone 25% faster',ic:'pic'},
 marche:{nom:'Forced March',b:'cour',c:{nour:120,or:40},t:28,age:1,d:'infantry and pikemen +15% speed',ic:'pas'},
 piques2:{nom:'Long Pikes',b:'cour',c:{nour:200,or:100},t:34,age:1,d:'pikemen +10 health, +10 vs cavalry',ic:'pique'},
 lames1:{nom:'Tempered Blades',b:'forge',c:{nour:100},t:26,d:'melee +1 attack',ic:'epee'},
 lames2:{nom:'Damascus Blades',b:'forge',c:{nour:200,or:100},t:36,age:1,apres:'lames1',d:'melee +2 attack',ic:'epee'},
 pointes1:{nom:'Fletched Arrows',b:'forge',c:{nour:80,or:50},t:26,d:'shooters and towers +1 attack, +1 range',ic:'fleche'},
 pointes2:{nom:'Barbed Heads',b:'forge',c:{nour:180,or:100},t:36,age:1,apres:'pointes1',d:'shooters and towers +1 attack, +1 range',ic:'fleche'},
 cuir:{nom:'Boiled Leather',b:'forge',c:{nour:100},t:26,d:'fighters +1/+1 armor',ic:'bouclier'},
 ecailles:{nom:'Chainmail',b:'forge',c:{nour:200,or:100},t:36,age:1,apres:'cuir',d:'fighters +1/+2 armor',ic:'bouclier'},
 balistique:{nom:'Ballistics',b:'univ',c:{bois:300,or:175},t:45,age:1,d:'archers, towers and castles aim where the target is heading',ic:'cible'},
 maconnerie:{nom:'Masonry',b:'univ',c:{bois:175,pier:150},t:40,age:1,d:'buildings +20% health, +1/+2 armor',ic:'mur'},
 meurtrieres:{nom:'Arrow Slits',b:'univ',c:{nour:200,pier:150},t:40,age:1,d:'towers and castles +3 attack',ic:'mur'},
 herbes:{nom:'Herbalism',b:'univ',c:{nour:150,or:75},t:28,age:1,d:'the <b>castle</b> and <b>monks</b> heal twice as fast',ic:'soin'},
 contrepoids:{nom:'Counterweight',b:'atelier',c:{bois:250,or:200},t:45,age:2,d:'trebuchets +2 range, +15% damage',ic:'treb'},
 ferveur:{nom:'Fervor',b:'univ',c:{or:140},t:28,age:1,d:'monks +15% speed, faith regained 40% faster',ic:'foi'},
 perspective:{nom:'Perspective',b:'univ',c:{bois:150,or:75},t:32,age:1,d:'<b>Renaissance</b>: construction 30% faster, towers and castles +1 range'},
 humanisme:{nom:'Humanism',b:'univ',c:{nour:200,or:50},t:32,age:1,d:'<b>Renaissance</b>: villagers trained 30% faster'},
 imprimerie:{nom:'Printing Press',b:'univ',c:{bois:200,or:100},t:36,age:1,d:'<b>Renaissance</b>: all research 30% faster'},
 comptes:{nom:'Double-Entry Bookkeeping',b:'univ',c:{nour:150,or:100},t:35,age:1,d:'<b>Renaissance</b>: all gathering +10%, villagers carry 5 more'},
 lumieres:{nom:'The Enlightenment',b:'univ',c:{nour:250,or:150},t:40,age:2,d:'<b>Revolutions</b>: all gathering +10%'},
 romantisme:{nom:'Romanticism',b:'univ',c:{nour:250,or:200},t:40,age:2,d:'<b>Revolutions</b>: inspired, your fighters gain 10% health'},
 levee:{nom:'Levee en Masse',b:'univ',c:{nour:350,or:150},t:40,age:2,d:'<b>Revolutions</b>: fighters trained 35% faster'},
 vapeur:{nom:'Steam Engine',b:'univ',c:{bois:300,pier:200},t:46,age:3,d:'<b>Industry</b>: wood, gold and stone gathered 20% faster'},
 acier:{nom:'Bessemer Steel',b:'univ',c:{nour:300,or:300},t:46,age:3,d:'<b>Industry</b>: melee +2 attack, fighters +1/+1 armor'},
 rail:{nom:'Railroad',b:'univ',c:{bois:350,or:250},t:50,age:3,d:'<b>Industry</b>: all your units +10% speed, siege engines +25%'},
 guet:{nom:'Reinforced Towers',b:'tour',c:{nour:100,pier:150},t:30,age:1,d:'towers +40% health, +3 attack'},
 donjon:{nom:'Keeps',b:'tour',c:{nour:300,pier:250},t:44,age:2,apres:'guet',d:'towers +1 range, two extra arrows per volley'},
 rempart:{nom:'Thick Ramparts',b:'mur',c:{pier:150},t:28,age:1,d:'walls and gates +50% health'},
 contrefort:{nom:'Buttresses',b:'mur',c:{nour:200,pier:250},t:40,age:2,apres:'rempart',d:'walls and gates +50% health, +4/+4 armor'},
 herse:{nom:'Portcullis',b:'porte',c:{bois:100,pier:100},t:28,age:1,d:'gates +60% health'},
 etage:{nom:'Two-Storey Houses',b:'case_',c:{bois:200,pier:50},t:30,age:1,d:'each house holds 2 more people'},
 immeuble:{nom:'Apartments',b:'case_',c:{bois:350,pier:200},t:44,age:3,apres:'etage',d:'each house holds 3 more people again'},
 assolement:{nom:'Three-Field Rotation',b:'moulin',c:{nour:150,bois:100},t:30,age:1,d:'new fields hold 45% more food'},
 vitraux:{nom:'Stained Glass',b:'eglise',c:{bois:100,or:120},t:30,age:1,d:'church relics yield 50% more gold'},
 theologie:{nom:'Theology',b:'univ',c:{nour:150,or:200},t:36,age:1,d:'your monks can convert enemy monks'},
 christ:{nom:'Catholicism',b:'univ',c:{},t:1,age:1,rel:1,choix:1,d:'hospices: universities heal twice as much, and further; a monk costs 25% less gold'},
 protest:{nom:'Protestantism',b:'univ',c:{},t:1,age:1,rel:1,choix:1,d:'work ethic: gold gathered 20% faster and research 10% faster'},
 islam:{nom:'Islam',b:'univ',c:{},t:1,age:1,rel:1,choix:1,d:'irrigated gardens: food gathered 15% faster'},
 judaisme:{nom:'Judaism',b:'univ',c:{},t:1,age:1,rel:1,choix:1,d:'study of texts: research 20% faster'},
 monar:{nom:'Constitutional Monarchy',b:'univ',c:{},t:1,age:2,choix:2,d:'the Crown and Parliament: buildings +10% health, cavalry +15% health'},
 repub:{nom:'Republic',b:'univ',c:{},t:1,age:2,choix:2,d:'mass conscription: swordsmen, pikemen and ranged units trained 25% faster'},
 empire:{nom:'Empire',b:'univ',c:{},t:1,age:2,choix:2,d:'the Grand Army: all your fighters gain +1 attack, siege engines +10'},
 capital:{nom:'Capitalism',b:'univ',c:{},t:1,age:3,choix:3,d:'the Stock Exchange: +2 gold per second, no matter what'},
 social:{nom:'Socialism',b:'univ',c:{},t:1,age:3,choix:3,d:'shared labor: villagers +12% gathering and +20 health'},
 terrasses:{nom:'Royal Estates',b:'univ',c:{nour:200,bois:150},t:32,age:1,d:'<b>Frankish knowledge</b>: food +10% and walls, towers and gates +10% health'},
 steppe:{nom:'Steppe Masters',b:'univ',c:{},t:1,age:1,choix:9,d:'<b>Okhran Knowledge</b>: cavalry 8% faster'},
 redemption:{nom:'Redemption',b:'univ',c:{or:250},t:36,age:1,d:'monks can also convert siege engines',ic:'treb'},
 etriers:{nom:'Stirrups',b:'chateau',c:{nour:250,or:150},t:40,age:2,d:'cavalry +25 health, +5% speed',ic:'cheval'}};
const tq=(eq,id)=>S&&S.tec[eq][id]===1?1:0;
const RELS=Object.keys(TECH).filter(k=>TECH[k].rel),relig=eq=>RELS.find(k=>S.tec[eq][k]);
/* actual stats, including technologies */
const dgU=(eq,t)=>dgU0(eq,t)+(tq(eq,'empire')?U[t].engin?10:t!=='batisseur'&&!U[t].foi?1:0:0),dgU0=(eq,t)=>{const d=U[t];return d.engin?d.dg:d.pe?d.dg+tq(eq,'pointes1')+tq(eq,'pointes2'):t==='batisseur'?d.dg:d.dg+tq(eq,'lames1')+2*tq(eq,'lames2')+(d.foi?0:2*tq(eq,'acier'))};
const poU=(eq,t)=>{const d=U[t];return d.pe?d.po+tq(eq,'pointes1')+tq(eq,'pointes2'):t==='trebuchet'?d.po+2*tq(eq,'contrepoids'):d.po};
const vU=(eq,t)=>{const d=U[t];return d.v*(d.cl==='cav'&&tq(eq,'steppe')?1.08:1)*(tq(eq,'rail')?d.engin?1.25:1.1:1)*((d.cl==='inf'||d.cl==='pique')&&tq(eq,'marche')?1.15:d.cl==='vill'?(tq(eq,'brouette')?1.1:1)*(tq(eq,'agraire')?1.1:1):d.cl==='cav'&&tq(eq,'etriers')?1.05:d.foi&&tq(eq,'ferveur')?1.15:1)};
const amU=(eq,t)=>{const d=U[t],a=d.am.slice();if(d.cl==='vill'){a[0]+=tq(eq,'manteaux');a[1]+=tq(eq,'manteaux')}else if(!d.engin){a[0]+=tq(eq,'cuir')+tq(eq,'ecailles')+tq(eq,'acier');a[1]+=tq(eq,'cuir')+2*tq(eq,'ecailles')+tq(eq,'acier')}return a};
const amB=(eq,t)=>{const a=(B[t].am||[1,10]).slice(),k=tq(eq,'maconnerie'),f=t==='mur'||t==='porte'?4*tq(eq,'contrefort'):0;a[0]+=k+f;a[1]+=2*k+f;return a};
const pvMax=(eq,t)=>U[t]?Math.round((U[t].arme&&!U[t].engin&&!U[t].foi&&tq(eq,'romantisme')?1.1:1)*(U[t].pv+(t==='batisseur'?15*tq(eq,'manteaux')+20*tq(eq,'social'):t==='piquier'?10*tq(eq,'piques2'):U[t].cl==='cav'?25*tq(eq,'etriers')+U[t].pv*.15*tq(eq,'monar'):0))):Math.round(B[t].pv*(1+.2*tq(eq,'maconnerie')+.1*tq(eq,'monar')+(t==='tour'||t==='mur'||t==='porte'?.1*tq(eq,'terrasses'):0)+(t==='tour'?.4*tq(eq,'guet'):t==='mur'||t==='porte'?.5*tq(eq,'rempart')+.5*tq(eq,'contrefort')+(t==='porte'?.6*tq(eq,'herse'):0):0)));
const bonU=(eq,t,cl)=>(U[t].bon[cl]||0)+(t==='piquier'&&cl==='cav'?10*tq(eq,'piques2'):0)+(t==='trebuchet'&&cl==='bat'?30*tq(eq,'contrepoids'):0);
const classe=c=>c.b?'bat':U[c.type].cl;
const armure=(c,pe)=>(c.b?amB(c.eq,c.type):amU(c.eq,c.type))[pe?1:0];
/* armor (melee or ranged) reduces the base attack; the bonus against a class is added in full */
const degats=(eq,t,c)=>{const b=bonU(eq,t,classe(c));return Math.max(1,Math.max(0,dgU(eq,t)+Math.min(0,b)-armure(c,U[t].pe))+Math.max(0,b))};
/* availability: '' if possible, otherwise the reason */
const manque=(eq,x)=>S.age[eq]<(x.age||0)?'requires: '+AGES[x.age]:x.apres&&!tq(eq,x.apres)?'requires: '+TECH[x.apres].nom:'';
let DPR=1,S=null,sel=[],cam={x:0,y:0,z:1},W,H,souris={x:0,y:0,dedans:false},touches={},glisse=null,pan=null,place=null,modeA=false,pause=false,muet=false,sig='',msgT=0,terrain,fog=document.createElement('canvas'),carte=document.createElement('canvas');
fog.width=N*4;fog.height=N*2;carte.width=carte.height=N;
const I=(x,y)=>y*N+x,dans=(x,y)=>x>=0&&y>=0&&x<N&&y<N,iso=(x,y)=>[(x-y)*32,(x+y)*16-haut(x,y)];
/* terrain: height in screen points at each corner of a tile, interpolated between corners */
let HT=null;const haut=(x,y)=>{if(!HT)return 0;x=x<0?0:x>N?N:x;y=y<0?0:y>N?N:y;const a=Math.min(N-1,x|0),b=Math.min(N-1,y|0),i=b*(N+1)+a,p=HT[i],q=HT[i+1],r=HT[i+N+1],s=HT[i+N+2];if(!p&&!q&&!r&&!s)return 0;const u=x-a,v=y-b;return(p*(1-u)+q*u)*(1-v)+(r*(1-u)+s*u)*v};
const plate=(x,y)=>{const i=y*(N+1)+x,p=HT[i];return Math.abs(HT[i+1]-p)<.5&&Math.abs(HT[i+N+1]-p)<.5&&Math.abs(HT[i+N+2]-p)<.5};
/* world point under a screen point, including terrain */
const versSol=(a,b)=>{let h=0,x,y;for(let k=0;k<16;k++){x=(a/32+(b+h)/16)/2;y=((b+h)/16-a/32)/2;const n=haut(x,y);if(Math.abs(n-h)<.05)break;h=n}return[x,y]};
const pente=(a,b)=>{const d=haut(...centre(a))-haut(...centre(b));return d>12?1.25:d<-12?.75:1};
const borne=(v,a,b)=>Math.max(a,Math.min(b,v));
function rnd(){let s=S.graine=(S.graine+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
/* EQP: side on the move. passable = passable for it (one of its Gates will open); open = passable right now */
let EQP=0;
const passe=b=>!b.vif||(EQP===b.eq?!b.clos:b.o>.9),seuil=(b,x,y)=>b.type==='porte'&&b.prog>=1&&(b.or?y-b.y===1||y-b.y===2:x-b.x===1||x-b.x===2);
const passable=(x,y)=>{if(!dans(x,y))return false;const i=I(x,y),b=S.bloc[i],t=S.T[i];if(b&&!b.champ&&!(seuil(b,x,y)&&passe(b)))return false;return!(t===3||t===1||t===2&&S.crue)||!!S.pont[i]&&passe(S.pont[i])};
const battant=(x,y)=>{const i=I(x,y),b=S.bloc[i];return b&&b.type==='porte'?b:S.T[i]&&S.pont[i]&&(S.T[i]===1||S.crue)?S.pont[i]:null},ouvert=(x,y)=>{const b=battant(x,y);return!b||!b.vif||b.o>.9};
/* connected zones, to tell right away whether a Wall blocks the way */
const ZO=[{},{}];function relie(x,y,a,b){const z=ZO[EQP];if(z.s!==S||S.t>=z.t+1||S.t<z.t){z.s=S;z.t=S.t;if(RS){grille();RS.x.mark_zones(EQP);z.l=RS.zone[EQP]}else{const l=z.l||(z.l=new Uint16Array(N*N)),f=z.f||(z.f=new Int32Array(N*N));l.fill(0);let n=0;for(let i=0;i<N*N;i++)if(!l[i]&&passable(i%N,i/N|0)){n++;let k=0,m=0;f[m++]=i;l[i]=n;while(k<m){const j=f[k++],X=j%N,Y=j/N|0;for(const[p,q]of VOIS){const c=X+p,d=Y+q;if(dans(c,d)&&!l[I(c,d)]&&passable(c,d)){l[I(c,d)]=n;f[m++]=I(c,d)}}}}}}
 const p=z.l[I(borne(x|0,0,N-1),borne(y|0,0,N-1))],q=z.l[I(borne(a|0,0,N-1),borne(b|0,0,N-1))];return!p||p===q}
const VOIS=[[1,0],[-1,0],[0,1],[0,-1]];
/* a Gate finished at the water's edge gets a deck */
function ponter(b){for(const[dx,dy]of b.or?[[1,0],[-1,0]]:[[0,1],[0,-1]]){const c=k=>[1,2].map(m=>b.or?[b.x+dx*k,b.y+m]:[b.x+m,b.y+dy*k]),eau=k=>c(k).every(q=>dans(...q)&&S.T[I(...q)]%3);let n=0;while(n<5&&eau(n+1))n++;
  if(n&&n<5&&c(n+1).every(q=>dans(...q)&&!S.T[I(...q)])){b.pont={dx,dy,n};for(let k=1;k<=n;k++)for(const q of c(k))S.pont[I(...q)]=b;S.ponts.push(b);return}}}
/* opens at its owners' request, waits for the passage to be clear before closing */
function majPorte(b,dt){let v=b.tenue&&!b.clos||b.dem>S.t&&!b.clos;if(!v&&b.o>0){const r=rect(b);if(S.ents.some(e=>e.u&&e.vif&&e.x>r.x0-.1&&e.x<r.x1+.1&&e.y>r.y0-.1&&e.y<r.y1+.1&&!(S.T[I(e.x|0,e.y|0)]===0&&!S.bloc[I(e.x|0,e.y|0)])))v=true}
 const a=b.o;b.o=borne(a+(v?dt:-dt)/(b.pont?.75:.4),0,1);if((a===0)!==(b.o===0)&&visible(b))jouer(v?'porteo':'portef',b)}

