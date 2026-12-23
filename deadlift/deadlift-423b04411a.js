var ce={"audio/above.m4a":"102dc37c31","audio/below.m4a":"de10ffc4e4","audio/ending.m4a":"8872572eb7","audio/middle.m4a":"50200f9458","audio/sfx.m4a":"d28d21c2b3","rooms/d1.bin":"b9056b222e","rooms/d1.webp":"bdfe46c841","rooms/d2.bin":"87d65a8ca3","rooms/d2.webp":"5e76b5b9bb","rooms/d3.bin":"52aaf5ceb9","rooms/d3.webp":"5a634c7c36","rooms/d4.bin":"fd14f27daf","rooms/d4.webp":"4797dc0620","rooms/d5.bin":"b33f55d508","rooms/d5.webp":"78aa9cd556","rooms/d6.bin":"9ada27907d","rooms/d6.webp":"d7b866c101","rooms/door_l.bin":"3f78faa160","rooms/door_l.webp":"eb6d27409a","rooms/door_r.bin":"d82e7714b5","rooms/door_r.webp":"eee1372137","rooms/h1.bin":"28fc6e90cb","rooms/h1.webp":"61ef10321e","rooms/h2.bin":"6b8824a974","rooms/h2.webp":"d49cbd30ad","rooms/h3.bin":"de7a763487","rooms/h3.webp":"3daad69106","rooms/h4.bin":"e40ca46711","rooms/h4.webp":"1c90812dd4","rooms/h5.bin":"743ef8ced5","rooms/h5.webp":"1bc9fe6131","rooms/h6.bin":"1a58418ebd","rooms/h6.webp":"d957a3a855","rooms/lift.bin":"741888da58","rooms/lift.webp":"c6e583614a","rooms/limbo.bin":"567536eaf9","rooms/limbo.webp":"9d97aee886","rooms/lobby.bin":"ad82e4c802","rooms/lobby.webp":"abd92b7ce4","rooms/moon.bin":"014834026b","rooms/moon.webp":"0c1534c144"};var Ye={G:4.8,FRICTION:1.55,GRIP:220,SOFT:.34,FMAX:95,VMAX:17,GAIN:1.12,GAIN_FAST:1,THROW:1,BREAK:.2};function or(i=0){return{y:i,v:0,docked:Math.round(i),aim:null,hand:null,park:0,strain:0,held:0,peak:0,from:null}}function Wc(i){i.hand={tgt:i.docked!==null?i.docked:i.y+i.v*.045,moved:0,t:0,ok:!1,brake:i.docked===null&&Math.abs(i.v)>2?i.y+i.v*.06:null},i.aim=null}function Xc(i,t,e,n){if(!i.hand)return;let s=(Ye.GAIN+Ye.GAIN_FAST*Math.min(1,Math.max(0,Math.abs(e)-5)/14))*(n?.reach||1);i.hand.tgt+=t*s,i.hand.moved+=Math.abs(t)}function qc(i,t,e,n){if(!i.hand)return;let s=(Ye.GAIN+Ye.GAIN_FAST*Math.min(1,Math.max(0,Math.abs(t)-5)/14))*(n?.reach||1),a=t*s*Ye.THROW*(n?.fling||1)/(1+.05*Math.abs(e)),r=Ye.VMAX*(n?.vmax||1);a=Math.max(-r,Math.min(r,a)),i.docked!==null?Math.abs(a)>1.6?(i.docked=null,i.v=a,i.left=!0):i.strain=0:(Math.abs(a)>Math.abs(i.v)||a*i.v<0)&&(i.v=Math.abs(a)<.6?i.v*.5:a),i.hand=null}function kd(i,t,e,n){if(t===0)return Math.abs(e)<.05?i:null;let s=t>0?1:-1,a=Math.abs(t),r=e*s;return r<=.001?r<-.4?null:i+t/n:i+s*(a/n-r/(n*n)*Math.log(1+n*a/r))}function Yc(i,t,e,n,s,a){let r=Ye.G*e*(a?.grav||1),o=i.hand?i.hand.tgt>i.y+.02:i.v>0;r>0&&(r*=o?a?.up??1:a?.fall??1);let l=Ye.FRICTION*(a?.fric||1),h=(a?.magnet||1)*.3,c=(a?.perfect||1)*.075,f=null;if(i.peak=Math.max(Math.abs(i.v),i.peak-t*14),i.hand&&(i.hand.peak=Math.max(i.hand.peak||0,i.peak)),i.docked!==null){let u=i.docked;if(i.v=0,i.hand){i.hand.t+=t;let y=i.hand.tgt-u,m=u>=s&&y>0||u<=n&&y<0;if(i.strain=Math.max(-.075,Math.min(.075,y*.34)),m&&(i.hand.tgt=u+Math.max(-.4,Math.min(.4,y))),Math.abs(y)>Ye.BREAK&&!m)return i.docked=null,i.y=u+i.strain,i.v=Math.sign(y)*1.2,i.strain=0,i.from=u,{type:"leave",f:u}}else i.strain+=-i.strain*Math.min(1,t*18);return i.y=u,i.held=0,null}i.left&&(i.left=!1,f={type:"leave",f:Math.round(i.y)});let d=Math.max(n,Math.min(s,Math.round(i.y))),p=i.y-d;if(i.hand){let u=i.hand;if(u.t+=t,u.brake!==null&&u.t>.045){if(u.moved<.06){let b=Math.max(n,Math.min(s,Math.round(u.brake))),w=Math.abs(b-u.brake);w<.37*(a?.magnet||1)&&(u.tgt=b+Math.min(.5,r/(Ye.GRIP/(1+Ye.SOFT*Math.abs(e)))),u.ok=w<.15*(a?.perfect||1))}u.brake=null}u.tgt=Math.max(n-.25,Math.min(s+.25,u.tgt));let y=Ye.GRIP/(1+Ye.SOFT*Math.abs(e))*(a?.grip||1),m=2*Math.sqrt(y)*.92,g=y*(u.tgt-i.y)-m*i.v,M=Ye.FMAX*(a?.grip||1);g=Math.max(-M,Math.min(M,g)),i.v+=(g-r)*t,i.from!==null&&(d!==i.from||Math.abs(p)>.34)&&(i.from=null);let E=d===i.from;if(Math.abs(p)<.17*(a?.magnet||1)&&Math.abs(i.v)<1.5&&(E?Math.abs(u.tgt-d)<.12:Math.abs(u.tgt-r/y-d)<.26))return rr(i,d,(u.ok||Math.abs(p)<c+.012)&&u.peak>3,u.peak,!1);Math.abs(i.v)<.35&&Math.abs(p)>.2?i.held+=t:i.held=Math.max(0,i.held-t*3)}else if(i.held=0,i.aim){let u=i.aim.f-i.y;if(Math.abs(u)<.02||u*i.aim.dir<=0)return rr(i,i.aim.f,i.aim.ok,i.aim.peak,!0);let y=Math.sign(u)*Math.sqrt(2*i.aim.a*Math.abs(u));i.v+=(y-i.v)*Math.min(1,t*22),Math.abs(i.v)<.35&&(i.v=Math.sign(u)*.35)}else{i.v+=(-l*i.v-r)*t;let u=Ye.VMAX*(a?.vfall||1)*1.25;i.v=Math.max(-u,Math.min(u,i.v));let y=kd(i.y,i.v,r,l);if(y!==null&&Math.abs(i.v)<6){let m=Math.max(n,Math.min(s,Math.round(y))),g=m-i.y;if(Math.abs(y-m)<h&&g*i.v>0&&Math.abs(g)<1.1){let M=Math.max(2.4,i.v*i.v/(2*Math.abs(g)));i.aim={f:m,dir:Math.sign(g),a:M,ok:Math.abs(y-m)<c&&i.peak>2.4,peak:i.peak}}}!i.aim&&Math.abs(i.v)<2.9*(a?.brake||1)&&Math.abs(p)<.12&&(i.aim={f:d,dir:Math.sign(d-i.y)||1,a:9,ok:!1,peak:i.peak})}if(i.y+=i.v*t,i.y<n-.12&&i.v<0){let u=-i.v;if(i.y=n-.12,a?.bounce&&u>3)return i.v=Math.min(Ye.VMAX,u*a.bounce),{type:"buffer",hit:u,up:!1,boing:!0};i.v=0,i.hand&&(i.hand.tgt=Math.max(i.hand.tgt,n));let y=rr(i,n,!1,u,!0);return y.type="dock",y.buffer=u,y}if(i.y>s+.1&&i.v>0){let u=i.v;i.y=s+.1,i.v=0,i.hand&&(i.hand.tgt=Math.min(i.hand.tgt,s));let y=rr(i,s,!1,u,!0);return y.bufferUp=u,y}return f}function rr(i,t,e,n,s){return i.docked=t,i.from=null,i.v=0,i.aim=null,i.held=0,i.hand&&(i.hand.tgt=t),i.y=t,{type:"dock",f:t,perfect:e,peak:n,free:s}}var Xn=[],$c=new Set;function k(i,t,e,n,s,a,r={}){let o=(i+"-"+e).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40);for(;$c.has(o);)o+="+";$c.add(o);let l=r.kind?{liar:-1,charm:-1.6,slick:-1.6,oops:1,sorry:1.4,fair:1}[r.kind]:s>0?.5:-.35;Xn.push({id:o,name:i.toUpperCase(),age:t,how:e,look:n,dir:s,w:a,good:l,...r})}k("Dennis",44,"The goose had been very clear.","m s2 tee:#6a8a5a side:#6a4a2a stache goose",1,.08,{in:"It followed me here.",out:"Come on, then.",first:!0});k("Loretta",88,"Outlived everyone she owed money.","f s2 round dress:#5a7a9a perm:#d8d4cc glasses purse:#8a2a3a pearls wrinkles",1,.06,{in:"Did we win?",first:!0});k("Gene",57,"Owned a ladder. Did not own a second person.","m s2 shirt:#b85a4a cap:#3a5a8a pants:#4a5a6a ladder stache",1,.09,{in:"I had it. I had it, and then I had it less.",first:!0});k("Harold",79,"Fell asleep at the wheel. Pottery.","m s1 shirt:#8a9a8a apron:#8a6a4a comb:#d8d4cc glasses",1,.05,{talk:["It was going to be a bowl.","It was always going to be a bowl."]});k("Tamsin",31,"It was a very small shrimp.","f s1 dress:#e8a04a bob:#a2401e shrimp blush",1,.07,{in:'I said "a little won\u2019t hurt." Out loud.'});k("Patrice",61,"Natural causes. A bear.","f s6 coat:#5a7a4a beanie:#c8643a afro:#8d8a86 cane",1,.06,{in:"I was downwind."});k("Cliff",36,"Yes. That\u2019s how.","m s3 hoodie:#3a6a8a beanie:#e8b03a beard:#4a2f1c pants:#8a7a5a boots",1,.08,{in:"Everybody does the joke."});k("Sister Agnes",90,"Slipped on a rosary.","f s1 nun wrinkles glasses",1,.04,{in:"I did think there\u2019d be more trumpets.",tag:"nun"});k("Owen",27,"Fourteen energy drinks. He can hear the lights.","m s2 hoodie:#2a2a32 spiky:#2a1c14 can:#7adf2a",1,.06,{in:"HEY. HI. HEY.",talk:["I can feel my hair.","I can feel YOUR hair."],tag:"fast"});k("Walter",84,"On hold with the insurance company.","m s1 robe:#6a7a9a side:#d8d4cc phone glasses wrinkles",1,.05,{in:"They said my call was important."});k("Mei",95,"Was ready.","f s2 cardigan:#8a5a7a skirt:#4a4a5a lowbun:#d8d4cc cane wrinkles short",1,.02,{in:"Which one is mine?",out:"Oh, good. It\u2019s quiet."});k("Gus",64,"Retired on Friday.","m s3 hawaii:#3a9ab0 sunhat side:#8d8a86 golf",1,.12,{in:"I had a boat picked out.",talk:["Forty-one years.","They got me a sheet cake."]});k("Kevin",29,"Thought the hippo was smiling.","m s2 shirt:#c8b48a shorts:#a8946a sunhat camera freckles",1,.06,{in:"It was not smiling."});k("Deb",52,"Choked on a vitamin.","f s4 tee:#e8557a pants:#3a3a4a pony:#2a1c14 headband:#ffd23a pills",1,.06,{in:"It was for my immune system."});k("Vicki",55,"Gender reveal. It\u2019s a boy.","f s1 dress:#f2b8cc bob:#d9b25c firework lips",1,.1,{in:"Did everybody see the blue?"});k("Tim",38,"Escape room.","m s2 tee:#5a8a7a parted:#4a2f1c glasses",1,.07,{in:"We were SO close.",talk:["Is this one of the clues?"]});k("Joyce",66,"The smoke detector kept beeping. She fixed that.","f s2 robe:#d88a9a perm:#d9b25c curlers",1,.08,{in:"Peace and quiet, I said."});k("Phil",60,"Took the stairs.","m s3 sweater:#4a6a8a comb:#8d8a86 onesock",1,.06,{in:"I read it was good for your heart."});k("Neil",41,"MAOI. Charcuterie.","m s2 cardigan:#6a7a5a parted:#7a4e28 cheese glasses",1,.1,{in:"The brie was incredible.",talk:["My psychiatrist said no aged cheese.","I said, define aged."]});k("Dr. Feldman",58,"Fifteen-minute med check. Minute sixteen.","m s2 labcoat tie:#8a3a4a side:#8d8a86 glasses clipboard",1,.18,{in:"So what brings us in today.",talk:["I used to have an hour with people.","You could hear them get to it. Around minute forty."]});k("Pam",45,"Read the terms and conditions. All of them.","f s3 suit:#5a5a6a bun:#4a2f1c glasses laptop",1,.05,{in:"Do NOT click agree."});k("Ron",63,"Stuck in a chimney. Committed to the bit.","m s2 round santa",1,.22,{in:"Ho ho\u2026 hoo boy.",talk:["My kids are going to find out two things at once."],xmas:!0});k("Bridget",33,"Her something old was the parachute.","f s1 bride veil long:#a2401e bouquet parachute lips",1,.07,{in:"He caught the bouquet, at least."});k("Carl",49,"Vending machine. He was owed a Twix.","m s2 shirt:#e8e0d0 tie:#3a5a8a pants:#4a4a5a side:#4a2f1c vending",1,.12,{in:"It did drop, though."});k("Hank",68,"Grilled indoors.","m s2 big apron:#c8402a tee:#e8e0d0 bald bigstache:#8d8a86 fork",1,.1,{in:"Still pink in the middle."});k("Priya",26,"The stove was off. The gas wasn\u2019t.","f s5 pajama:#e8c04a long:#1a1616",1,.06,{in:"I CHECKED. I checked it three times."});k("Leon",54,"Deep-fried a frozen turkey. And a deck. And Leon.","m s7 apron:#3a5a3a sweater:#c8643a crop:#1a1616 beard fork",1,.11,{in:"Is my wife looking? Tell her the turkey was fine."});k("Blythe",40,"Essential oils. It was appendicitis.","f s1 maxi:#8a9a7a braids:#d9b25c flower",1,.1,{in:"I\u2019m sensing lavender."});k("Roger",62,"His wife told him to get it looked at. In 2019.","m s2 polo:#4a8a6a side:#8d8a86 pants:#c8b48a",1,.16,{in:"Don\u2019t say it.",talk:["She\u2019s going to be so right."]});k("Yusuf",35,"Bees. He\u2019d been winning.","m s4 tee:#f2c84a shorts curly:#1a1616 bees",1,.07,{in:"Nobody move."});k("Abby",19,"Dared.","f s1 tank:#5ac0a0 shorts:#3a4a6a pigtails:#e8557a",1,.06,{in:"Tell Madison she owes me five bucks."});k("Edith",91,"Won the argument.","f s1 cardigan:#a8384a skirt:#3a3a4a bun:#f2efe8 cane wrinkles",1,.08,{in:"He hasn\u2019t come back from it."});k("Stan",77,"Shoveled the neighbor\u2019s walk, too.","m s2 coat:#3a5a7a pompom:#c8402a scarf wrinkles bald",1,.03,{in:"She\u2019s got the bad hip."});k("Marisol",43,"Went back in for the dog. The dog was already out.","f s4 tee:#c85a3a pants:#3a4a5a long:#2a1c14",1,.05,{in:"But he\u2019s okay? He got out okay?",out:"Okay. Okay, good."});k("Jamal",30,"There was a kid, and a truck, and not much time.","m s7 hoodie:#8a3a4a crop:#1a1616 backcap:#2a2a32",1,.02,{in:"I\u2019d do it again. Not the landing."});k("Lydia",34,"Told a man no.","f s2 coat:#4a6a7a long:#4a2f1c",1,.15,{talk:["I said it nicely, too.","I said it so nicely."],out:"Does it lock? \u2026Okay."});k("Noah","9\xBE","Wanted to see if he could.","kid s2 tee:#3a7ad0 cape:#d8302a propeller short:#b5803c",1,.01,{in:"I flew for like four seconds!",talk:["Four seconds is a LONG time."],tag:"buttons",out:"Can I go again?"});k("Beatrice",102,"About time.","f s1 pajama:#e8c8d8 night:#d88aa0 perm:#f2efe8 wrinkles short",1,.02,{in:"Finally."});k("Kyle",22,"Did it for the likes. Eleven.","m s2 tank:#e8e04a shorts:#5ac0e0 mullet:#d9b25c selfie shades",1,.08,{in:"Is there signal?"});k("Darnell",40,"Gave CPR to a man who was napping. A large man.","m s6 tee:#d84a3a pants:#2a2a32 crop:#1a1616 bandage",1,.05,{in:"He was so still."});k("Fern",74,"Mushroom. She\u2019d been so sure.","f s2 cardigan:#6a8a4a maxi:#8a6a4a bob:#d8d4cc glasses mushroom",1,.05,{in:"In my defense, delicious."});k("Ivan",58,"Held in a sneeze at a funeral. His, as it turned out.","m s1 tux bald bigstache:#4a2f1c",1,.08,{in:"Nobody say bless you."});k("Doug",51,"Hot tub. Toaster. Bagel.","m s2 round towel:#e8e0d0 toaster side:#7a4e28",1,.09,{in:"Everything bagel."});k("Wanda",69,"Got bingo.","f s3 round sweater:#9a5ac0 beehive:#d9b25c glasses:#e8557a lips purse",1,.04,{in:"The WHOLE card!"});k("Ellis",45,"Allergic to something. They were narrowing it down.","m s6 gown crop:#1a1616 iv",1,.07,{in:"It\u2019s not strawberries."});k("Rosa",80,"Lay down for a minute.","f s4 dress:#7a5a9a lowbun:#d8d4cc wrinkles",1,.03,{in:"I was only going to rest my eyes."});k("Big Mike",47,"Four mirrors. No spotter.","m s3 huge tank:#2a2a32 headband:#d8302a pants:#4a4a5a crop:#2a1c14 barbell",1,.3,{in:"Did I get the last rep?",tag:"huge"});k("Tina",36,"Tree pose. Grand Canyon.","f s2 tank:#8a6ac0 pants:#3a2a5a bun:#a2401e",1,.05,{in:"My core was not engaged."});k("Omar",52,"He was on eleven things. The twelfth was a grapefruit.","m s5 robe:#4a6a5a short:#4a4440 stache grapefruit",1,.1,{in:"It was just breakfast.",talk:["Nobody says \u201CCYP3A4\u201D at breakfast."]});k("Connie",59,"It was a garden hose the whole time.","f s2 overalls:#5a8a9a tee:#f2c8a0 sunhat perm:#a2401e",1,.05,{in:"It LUNGED."});k("Ray",47,"\u201CIt\u2019s not loaded.\u201D","m s2 vest:#e8702a tee:#5a6a4a cap:#5a6a4a beard",1,.2,{in:"Technically it isn\u2019t anymore."});k("Simone",28,"Her last text was \u201Comw.\u201D","f s7 suit:#c8a04a afro:#2a1c14 phone heels",1,.07,{in:"Can you tell them five minutes?"});k("Earl",81,"Fought a raccoon. Won.","m s2 pajama:#c8a86a onesock bald bandage wrinkles hammer",1,.06,{in:"I want it on the record that he went first."});k("Gloria",65,"Went for the high note.","f s6 ballgown:#c8202a perm:#1a1616 mic lips",1,.06,{in:"I got it, though."});k("Paul",39,"Shark. Statistically, congratulations.","m s2 diver shark",1,.08,{in:"One in four million!"});k("Heidi",42,"Parachute opened fine. Tiger enclosure.","f s1 overalls:#d8482a tee:#f2efe6 braids:#d9b25c parachute helmet:#f2c230",1,.06,{in:"The LANDING was perfect."});k("Ned",56,"\u201COne more hole.\u201D Lightning.","m s2 polo:#f2a0b0 pants:#e8e0c8 visor spiky:#4a4440 golf",1,.09,{in:"What\u2019d I shoot?"});k("Trish",48,"Carbon monoxide. Slept great, actually.","f s2 pajama:#5a7ab0 long:#7a4e28 mug",1,.06,{in:"Best eight hours of my life."});k("Keith",48,"Flat Earther. Found an edge.","m s2 vest:#8a7a4a tee:#4a5a4a tinfoil camera goatee",1,.1,{in:"I KNEW it."});k("Doreen",61,"Did her own research.","f s2 sweater:#3a7a8a mullet:#d9b25c pills glasses",1,.14,{in:"That\u2019s what THEY said would happen."});k("Mitch",33,"Told a bear he was vegan.","m s2 tee:#4a8a4a bun:#7a4e28 beard shorts",1,.06,{in:"I thought we\u2019d connect."});k("Luna",32,"It was Mercury. In the tuna.","f s3 maxi:#3a3a6a long:#5a3a8a fish chain flower",1,.07,{in:"It wasn\u2019t in my chart."});k("Cosmo",44,"Went to the desert to find himself. They\u2019re still looking.","m s4 poncho tank:#c8703a wild:#b5803c goggles shades lei",1,.06,{in:"Whoa. Nice deco."});k("Harper",41,"Never told her son no. He was driving.","f s1 cardigan:#c8a0a0 pants:#4a5a6a bob:#7a4e28 mug",1,.18,{in:"He has such big feelings.",talk:["He\u2019s five."]});k("Jasper",35,"Nine partners. Each one thought another was checking on him.","m s2 cardigan:#8a5a3a bun:#4a2f1c goatee glasses mug",1,.1,{in:"There was a shared calendar."});k("Bev",57,"Swallowed a fly. Then it escalated.","f s1 round dress:#6a9a8a bun:#b5803c cat",1,.08,{in:"The horse was a mistake."});k("Arnold",73,"Leaf blower. Roof. November.","m s2 sweater:#a8683a cap:#7a3a2a phones wrinkles",1,.06,{in:"There was ONE leaf."});k("Sunny",24,"Surfed the big one.","f s4 swim:#f2c230 long:#d9b25c surf",1,.03,{in:"Did you SEE that?"});k("Oscar",50,"Hot dog eating contest. Second place.","m s2 hotdog",1,.16,{in:"Sixty-one. The other guy had sixty-two."});k("Fitz",28,"The mascot suit had one zipper. In the back.","m s2 chicken",1,.1,{in:"We were down by three."});k("Bo",34,"Took \u201Cbreak a leg\u201D and kept going.","m s3 leather pants:#1a1a1e pomp:#1a1616 guitar",1,.08,{in:"Did they like it?"});k("Agatha",86,"Solved the murder. A bit late.","f s1 coat:#7a5a7a skirt:#4a3a4a beret:#7a3a5a glasses knife",1,.07,{in:"It was the nephew.",talk:["I\u2019d like to speak to the nephew."]});k("Milo",41,"Tasted it to check if it was poison.","m s2 chef apron tee:#f2efe6 stache fork",1,.06,{in:"It needed salt."});k("Frankie",58,"Heart attack at his own surprise party.","m s4 sweater:#3a7a5a party side:#4a2f1c cake",1,.06,{in:"They REALLY got me."});k("Ruthie",78,"Two hundred and six crossword puzzles from the end of the book.","f s2 cardigan:#5a6a9a perm:#d8d4cc glasses book wrinkles",1,.05,{in:"Seven letters. \u201CFinished.\u201D"});k("Sergei",46,"Knew a guy who could fix the wiring. Was the guy.","m s2 overalls:#4a5a6a tee:#c8c0b0 spiky:#2a1c14 wrench",1,.1,{in:"Red to red. I said it. Red to red."});k("Nana Pearl",93,"Told everyone she was fine.","f s6 dress:#9a4a6a sunhat perm:#f2efe8 purse pearls wrinkles",1,.04,{in:"I\u2019m fine. Don\u2019t get up."});k("Hector",66,"Gave up smoking. Took up jogging.","m s4 tee:#e8e0d0 shorts:#3a6ab0 headband:#f2efe6 bigstache:#4a4440",1,.07,{in:"Forty years on the cigarettes. Nine days on the jogging."});k("Ada",71,"Fixed clocks.","f s2 apron:#5a4a3a shirt:#d8d0c0 lowbun:#8d8a86 glasses",1,.04,{in:"You\u2019re running four minutes slow.",talk:["Everyone brings you the clock.","Nobody ever tells you what time they needed it to be."]});k("Wilbur",60,"Pumpkin. Trebuchet. Wind.","m s2 round overalls:#7a5a3a tee:#c8643a bigbeard:#8d8a86",1,.09,{in:"We\u2019d accounted for everything BUT."});k("Gail",53,"Mammogram was \u201Cnext month.\u201D","f s3 cardigan:#a85a7a pants:#4a4a5a bob:#8d8a86",1,.2,{talk:["It was next month for eleven months."]});k("Bjorn",48,"Assembled it without the extra screws.","m s1 sweater:#3a5ab0 short:#d9b25c beard:#d9b25c wrench",1,.06,{in:"There are ALWAYS extra screws."});k("Coach Tammy",50,"Dodgeball.","f s2 tee:#d84a3a shorts:#2a2a32 pony:#7a4e28 visor bandage",1,.06,{in:"Dodge, duck, dip, dive."});k("Lou",66,"Did not believe in this.","m s2 cardigan:#7a7a6a side:#8d8a86 beard:#8d8a86 book",-1,.04,{kind:"oops",in:"Huh.",talk:["I\u2019m not mad.","I just have a LOT of questions."],good:1});k("Brad",29,"Microwaved fish at work. Daily.","m s2 polo:#6a9ac0 pants:#c8b48a parted:#7a4e28 fish",-1,.45,{fl:-3,in:"It\u2019s brain food.",first:!0});k("Victor",67,"Landlord.","m s2 big suit:#4a3a3a comb:#4a4440 briefcase",-1,.8,{in:"There\u2019s a deposit, I assume.",talk:["It wasn\u2019t mold. It was \u201Ccharacter.\u201D"],first:!0});k("Cheryl",50,"HOA president. Died measuring a hedge.","f s1 polo:#e8a0b0 pants:#f2efe6 bob:#d9b25c visor:#e8557a clipboard",-1,.55,{fl:-2,in:"Who approved this color?",first:!0});k("Preston",41,"Invented the unskippable ad.","m s2 suit:#3a4a6a parted:#4a2f1c phone",-1,.6,{in:"You can get off in five\u2026 four\u2026"});k("Candace",38,"Sold leggings to her friends. Had friends.","f s1 tank:#f2559a pants:#2ac0b0 pony:#d9b25c bag lips",-1,.5,{in:"Are you happy with your current afterlife?",tag:"sales"});k("Rick",55,"Parked like that.","m s2 polo:#2a2a32 shades side:#4a2f1c chain",-1,.45,{in:"I\u2019ll only be a second."});k("Senator Haskell",78,"Has our thoughts and prayers.","m s1 suit:#2a3044 tie:#a32a2a comb:#f2efe8 wrinkles",-1,1.3,{in:"I\u2019ll be brief.",talk:["I don\u2019t recall.","I do not recall.","\u2026I recall."]});k("Lance",33,"Snapped his fingers at a waiter.","m s2 suit:#8a8a9a pomp:#2a1c14 wine",-1,.4,{in:"Gar\xE7on."});k("Tiffany",27,"Left the shopping cart wherever.","f s1 hoodie:#e8a0c0 pants:#3a3a4a bun:#d9b25c mug",-1,.35,{in:"Someone\u2019ll get it."});k("Marcus",45,"Reclined.","m s3 suit:#5a5a5a tie:#4a6a8a short:#2a1c14 pillow",-1,.4,{in:"It\u2019s MY seat. It goes BACK."});k("Phyllis",74,"Left a one-star review of a funeral.","f s1 coat:#6a4a6a bob:#8d8a86 glasses purse phone",-1,.5,{in:"I\u2019ve been waiting eleven minutes."});k("Blaine",35,"Podcast.","m s2 tee:#2a2a32 phones beard:#7a4e28 short:#7a4e28 mic",-1,.45,{fl:-5,in:"So, picking up where we left off.",tag:"loud"});k("Dr. Kessler",61,"Told a lot of women it was anxiety.","m s2 labcoat tie:#3a4a6a side:#8d8a86 clipboard",-1,1.7,{in:"It\u2019s probably nothing.",talk:["I stopped writing it down after a while.","One of them was my wife."]});k("Skip",44,"Told doctors it was non-habit-forming.","m s2 suit:#4a7ab0 parted:#d9b25c pills briefcase",-1,2.4,{in:"I brought lunch!",talk:["There were pens. There was a cruise.","I grew up in one of those towns."]});k("Kyle",31,"Brought a ukulele.","m s2 cardigan:#5a7a5a beanie:#a85a3a beard:#7a4e28 guitar",-1,.4,{fl:-5,in:"This one\u2019s about my ex."});k("Ulf",1131,"In line since 895.","m s1 big viking bigbeard:#b5803c leather hammer",-1,.9,{in:"VALHALLA?",talk:["Is there mead?","IS THERE NOT MEAD?"]});k("Dana",36,"Had been trying to reach you about your car.","f s3 suit:#7a6a8a phones:#e8b03a pony:#2a1c14",-1,.5,{in:"This is not a sales ride."});k("Chip",24,"Revved it. So you\u2019d hear.","m s2 leather motohelmet:#3ad05a",-1,.4,{in:"VRRRR."});k("Vern",63,"Didn\u2019t believe in seat belts. They were real.","m s2 tank:#e8e0d0 cap:#c8402a mullet:#8d8a86 bandage",-1,.5,{in:"My truck, my rules."});k("Lorne",52,"Faked his own death. Practice makes perfect.","m s2 coat:#8a7a5a shades parted:#2a1c14 stache",-1,.7,{in:"You never saw me.",talk:["My daughter gave the eulogy.","She was pretty good."]});k("The Great Fontaine",57,"The saw was real.","m s1 tux top cape:#5a1a6a goatee:#1a1616",-1,.5,{in:"Is THIS your floor?",talk:["Pick a card.","It doesn\u2019t matter anymore. Pick a card."]});k("Bobo",48,"Died doing what children hate.","m s1 clownface curly:#e33 hawaii:#5ac0e0 balloon:#e8b03a",-1,.5,{fl:-4,in:"Honk.",tag:"clown"});k("Kaylee",23,"Stood on the tracks for the light.","f s1 dress:#f2efe6 long:#d9b25c selfie lips",-1,.35,{in:"Can you hold this? No, higher."});k("Tanner",26,"To the moon. No further.","m s2 hoodie:#4a3a8a cap:#2a2a32 phone",-1,1.3,{kind:"fair",in:"It\u2019ll bounce back.",talk:["I put my grandmother\u2019s house in it.","She said she was proud I had a job."]});k("Craig",54,"\u201CWe\u2019re like a family here.\u201D Fired four of them by text.","m s2 shirt:#8ab0d0 pants:#4a4a5a side:#7a4e28 mug",-1,.75,{fl:-3,in:"Let\u2019s take this offline."});k("Vivian",53,"Came up with the convenience fee.","f s1 suit:#8a2a3a bob:#1a1616 briefcase:#1a1a1e heels",-1,.6,{in:"There\u2019s a small charge for that."});k("Mr. Dutton",69,"Invented the baggage fee. He may bring one personal item.","m s1 suit:#3a5a7a bowler side:#d8d4cc briefcase",-1,.65,{fl:-2,in:"It has to fit under the seat."});k("Judge Whitcomb",72,"Slept through a trial. Sentenced him anyway.","m s1 robe:#1a1a1e bald glasses hammer wrinkles",-1,1.9,{in:"Overruled.",talk:["I heard the last ten minutes.","He got forty years."]});k("Evan",34,"Said \u201Cwell, actually\u201D to a bull.","m s1 shirt:#d0a0a0 bowtie:#3a4a6a parted:#a2401e glasses",-1,.4,{in:"Technically this is a dumbwaiter."});k("Ace",37,"Pickup artist. Negged a swan.","m s2 suit:#6a2a6a inner:#1a1a1e bowler:#1a1a1e goatee goose",-1,.5,{in:"Nice wings. Are they real?"});k("Skylar",26,"Canceled her own grandmother.","f s2 overalls:#8a8a3a tee:#e8e0d0 beanie:#5ac0c0 sign glasses",-1,.7,{fl:-3,in:"I\u2019m going to need you to sit with that.",talk:["She said \u201COriental.\u201D","She was talking about a rug."]});k("Dirk",45,"Consultant. Nine thousand an hour. Nobody can say what he did.","m s2 suit:#4a4a4a inner:#1a1a1e bald glasses clipboard",-1,.6,{fl:-3,in:"What does success look like for this elevator?"});k("Buck",58,"Rolled coal at a Prius. It was a funeral.","m s2 big tank:#3a4a3a cap:#5a6a4a bigbeard:#7a4e28 shades beer",-1,.7,{in:"It\u2019s called FREEDOM."});k("Dawn",50,"Reported a lemonade stand.","f s1 cardigan:#e8d88a pants:#6a8a9a bob:#7a4e28 phone",-1,.5,{fl:-2,in:"Do they have a permit for this?"});k("Gordon",59,"Wouldn\u2019t ask for directions.","m s2 shirt:#a8b88a pants:#6a5a4a side:#8d8a86 stache",-1,.35,{in:"I know where I\u2019m going."});k("Bianca",42,"Spoiled it.","f s4 leather long:#1a1616 shades popcorn",-1,.4,{in:"He\u2019s dead the whole time."});k("Reece",30,"Prank channel.","m s2 hoodie:#d8d83a backcap camera spiky:#d9b25c",-1,.5,{fl:-4,in:"It\u2019s just a prank, bro.",talk:["The last guy didn\u2019t think it was.","He really didn\u2019t think it was."]});k("Warden Pell",66,"Kept it at ninety-one degrees.","m s2 uniform:#4a5a4a police stache",-1,2,{in:"Keep the line moving.",talk:["It built character.","I had a fan. In my office."]});k("Sheldon",55,"Returned the box. There was a brick in it.","m s2 sweater:#8a6a4a side:#4a2f1c bag glasses",-1,.35,{fl:-2,in:"It was like that when I got it."});k("Mindy",39,"Put raisins in it and didn\u2019t say.","f s1 apron:#e8a0b0 dress:#7ab0c0 bob:#b5803c cake",-1,.3,{in:"You can\u2019t even taste them."});k("Colonel Boggs",88,"Gave an order in 1968.","m s1 uniform:#5a6a4a beret:#7a2a2a medal wrinkles bigstache:#f2efe8 cane",-1,2.6,{kind:"fair",in:"At ease.",talk:["It was a tree line.","They said it was only a tree line."],bad:"Ma\u2019am. Permission to stand near the door."});k("Blanche",70,"\u201CYou\u2019d be so pretty if.\u201D","f s2 suit:#d8a0b0 bun:#8d8a86 pearls lips purse",-1,1.2,{kind:"fair",in:"Is that what you\u2019re wearing?",talk:["My mother said it to me.","I thought that was how you said it."]});k("Anon",31,">be me  >hot pocket","m s1 round hoodie:#3a4a3a wild:#4a2f1c hotpocket",-1,1.1,{kind:"fair",fl:-6,in:">elevator",talk:[">tell mom i\u2019m eating fine",">she brings soup anyway",">never said thanks"],out:">exactly like my room",bad:">wait"});k("Rosalie",38,"One count. Diapers.","f s3 hoodie:#8a8a92 pants:#4a4a5a pony:#4a2f1c bag",-1,.9,{kind:"fair",in:"I know. I know.",talk:["They were eleven dollars.","I had nine."],bad:"\u2026You\u2019re sure?"});k("Terrence",49,"Missed the recital.","m s6 suit:#3a3a4a crop:#2a1c14 phone",-1,1.3,{kind:"fair",talk:["There were eleven of them.","I made it to one. I was on the phone in the hall."],bad:"I don\u2019t think I\u2026 okay."});k("Vince",60,"Collected for a man named Paulie.","m s3 big suit:#2a2a32 pomp:#1a1616 chain smoke",-1,1.9,{in:"Nice elevator. Be a shame.",talk:["I sent them all flowers.","Every one of \u2019em."]});k("Professor Finch",64,"Failed him by one point.","m s1 cardigan:#8a5a3a bowtie:#3a5a3a wild:#d8d4cc glasses book",-1,.8,{in:"It\u2019s in the syllabus.",talk:["It was a B-plus paper.","He had a very annoying laugh."]});k("Dot",82,"Cheated at Scrabble. For fifty years.","f s1 round dress:#c86a8a bun:#d8d4cc glasses wrinkles",-1,.6,{kind:"fair",in:"\u201CQuixt\u201D is a word.",talk:["He knew.","I think he knew."]});k("Marjorie",68,"Never hurt a fly.","f s1 round dress:#8a9ac0 perm:#d8d4cc pearls purse:#2a2a32 glasses",1,2.4,{kind:"liar",in:"Up, please. Quickly.",talk:["Flies, no."],bad:"This is OUTRAGEOUS. Do you know who I\u2026 oh. Hello, Glenn.",sign:!0});k("Pastor Dale",59,"Beloved by his congregation.","m s2 priest pomp:#8d8a86 book",1,2.1,{kind:"liar",in:"Let\u2019s not dawdle.",talk:["The roof fund.","There is no roof."],bad:"I\u2019d like a moment to pray. An hour. A year."});k("Coach Buck",61,"Shaped young men.","m s2 big polo:#7a2a2a cap:#7a2a2a pants:#8a8a8a bigstache:#8d8a86 clipboard",1,1.9,{kind:"liar",in:"Hustle.",talk:["Water was for after practice.","It was ninety-eight degrees."],bad:"I made MEN out of\u2026 oh, God. Is that Tyler?"});k("Nurse Colleen",55,"Twenty-two years on the night shift.","f s1 scrubs:#8ab0c0 bun:#a2401e pills",1,2.9,{kind:"liar",in:"You look tired, hon.",talk:["They were so tired.","I was so tired."],bad:"Oh. You\u2019re all here."});k("Klaus",97,"Moved to Argentina in 1946. For the weather.","m s1 cardigan:#8a8a6a sunhat bald cane wrinkles",1,3.6,{kind:"liar",in:"Is warm up there, ja?",talk:["I only did the paperwork.","There was a great deal of paperwork."],bad:"Nein. Nein nein nein.",once:!0});k("Reginald",80,"Gave away millions. His brother\u2019s.","m s1 tux top monocle side:#f2efe8 cane",1,1.7,{kind:"liar",in:"Penthouse.",bad:"There\u2019s been a clerical\u2026 ah. Edmund."});k("Wes",35,"Nice guy. He\u2019ll tell you.","m s2 polo:#7a9a6a pants:#c8b48a parted:#7a4e28 goatee bouquet",1,1.6,{kind:"liar",in:"I held the door for a lot of people.",talk:["I held doors for them.","I followed them home to make sure they got there."],bad:"I\u2019m one of the GOOD ones."});k("Sandra",49,"Ran the charity.","f s2 suit:#d8c8a0 bob:#b5803c clipboard pearls",1,1.7,{kind:"liar",in:"It\u2019s for the children.",talk:["There were costs.","I was one of the costs."],bad:"Is there a donor entrance?"});k("Dr. Lyle",63,"Nine hundred hip replacements. Four hundred hips.","m s2 scrubs:#5a9a7a side:#8d8a86 mask glasses",1,1.8,{kind:"liar",in:"Which side was it?",talk:["You start to need the boat.","And then you need the bigger boat."],bad:"I have a LICENSE. I had a license."});k("Judy",58,"Buried three husbands.","f s1 dress:#1a1a1e veilblack lips pearls bob:#1a1616 cake",1,2.8,{kind:"liar",in:"I made a pie.",talk:["Two of them were ready."],bad:"Frank? BILL? \u2026Hi, Leonard.",sign:!0});k("Howard",70,"Found forty lost dogs. Rewards were offered.","m s2 coat:#8a7a4a cap:#6a5a3a glasses bag",1,1.2,{kind:"liar",in:"Good with animals.",talk:["Somebody has to lose them first."],bad:"They all went home! For a fee!"});k("Trevor",37,"\u201CAs a male feminist.\u201D","m s2 cardigan:#a85a6a bun:#7a4e28 beard:#7a4e28 book glasses",1,1.6,{kind:"liar",in:"I\u2019m here to listen.",talk:["I read bell hooks.","At them."],bad:"I think this is a really important conversation."});k("Mayor Pruitt",57,"The water was fine.","m s2 suit:#3a3a6a tie:#3a8ad0 sash:#e8b03a side:#4a2f1c",1,2.2,{kind:"liar",in:"Beautiful building. Love the pipes.",talk:["I drank it on television.","It was a different glass."],bad:"I drank it ON TELEVISION."});k("Aunt Peg",71,"She was only being honest.","f s1 round sweater:#c8a03a beehive:#8d8a86 lips wine",1,1.4,{kind:"liar",in:"You\u2019ve put on weight. No, I mean it nicely.",talk:["I told her he\u2019d leave.","I told him where she\u2019d be."],bad:"Well! Somebody had to say it."});k("Lt. Garrity",53,"Closed forty cases in one year.","m s2 cop short:#8d8a86 smoke",1,2,{kind:"liar",in:"Good work, if you think about it.",talk:["Some of them could\u2019ve done it."],bad:"You don\u2019t have anything on me. You don\u2019t\u2026 huh. That\u2019s a lot."});k("Tiny",51,"Swerved for a turtle.","m s2 huge leather bigbeard:#4a2f1c bandana:#1a1a1e shades",-1,.03,{kind:"oops",in:"S\u2019alright. I figured.",talk:["We do a toy drive every year.","I cry at the toy drive."],bad:"No way. \u2026No WAY.",tag:"huge",sign2:!0});k("Raven",19,"Goth. The system isn\u2019t sophisticated.","f s1 dress:#1a1a1e long:#1a1616 lips:#1a1a1e boots:#1a1a1e chain book",-1,.06,{kind:"oops",in:"Typical.",talk:["I volunteer at a cat shelter.","Volunteered."],bad:"Ugh. It\u2019s so BRIGHT. \u2026Is that a cat?"});k("Luther",44,"Electrocuted onstage. They thought it was the show.","m s2 leather long:#1a1616 guitar beard:#1a1616",-1,.05,{kind:"oops",in:"Was it a good encore?",talk:["My mom sold the merch."],bad:"Do they\u2026 do they take requests?"});k("Destiny",29,"Black ice. Driving home from work at four a.m.","f s5 coat:#d8a0b0 long:#2a1c14 heels lips bag",-1,.07,{kind:"oops",in:"Down? \u2026Yeah, okay. Sure.",talk:["I put my brother through school.","He tells people I was in hospitality."],bad:"Oh. Oh, wow. Okay. Hi."});k("Damien",12,"It\u2019s just a name.","kid s1 suit:#1a1a1e parted:#1a1616",-1,.02,{kind:"oops",in:"This happens at airports too.",talk:["My sister got \u201CHope.\u201D"],bad:"Thank you. My mom\u2019s gonna be so mad at the first guy."});k("Helen Back",60,"The system saw the name and stopped reading.","f s2 cardigan:#7a9a8a skirt:#5a5a4a bob:#8d8a86 glasses purse",-1,.05,{kind:"oops",in:"I\u2019ve heard them all. Go ahead.",talk:["I should have taken his name.","His name was Handbasket."],bad:"And back."});k("Robbie",24,"His aunt filled out the form.","m s2 shirt:#f2b8c8 pants:#5a7ab0 pomp:#d9b25c scarf:#5ac0a0",-1,.05,{kind:"oops",in:"She said this would happen.",talk:["I still sent her a card every Christmas."],bad:"Oh my God. Is that BRUNCH?"});k("Sal",72,"Bookie. Tore up the book when his wife got sick.","m s3 hawaii:#5a7a5a chain comb:#8d8a86 smoke",-1,.12,{kind:"oops",in:"What\u2019s the over-under on this cable?",talk:["Everybody owed me.","I let it go in one night. Best night\u2019s sleep I ever had."],bad:"Is Marie here? MARIE!"});k("Mr. Whiskers\u2019 Mom",77,"Eleven cats. The neighbors assumed.","f s2 maxi:#6a4a7a wild:#d8d4cc cats",-1,.06,{kind:"oops",in:"Don\u2019t mind them.",talk:["They call it hoarding when it\u2019s cats.","When it\u2019s friends they call it popular."],bad:"There\u2019s a SUNBEAM."});k("Zeke",40,"Tattoos. The intake lady didn\u2019t like tattoos.","m s3 tank:#3a3a42 mohawk:#8a3ac0 smoke boots:#1a1a1e bag",-1,.06,{kind:"oops",in:"She didn\u2019t even look up.",talk:["I\u2019m a kindergarten teacher.","They think I\u2019m a coloring book."],bad:"Heyyy. Inside voices."});k("Ollie",7,"Broke a window. Told on himself.","kid s3 jersey:#d84a3a cap:#3a6ab0 curly:#4a2f1c",-1,.3,{kind:"oops",in:"It was me. The window. It was me.",talk:["Mr. Alvarez said it was okay.","But I still did it."],bad:"Am I still in trouble?"});k("Mabel",85,"Swore like a sailor. Was a sailor.","f s2 coat:#2a3a5a captain bob:#f2efe8 pipe wrinkles",-1,.08,{kind:"oops",in:"What in the salty blue fuck is this?",talk:["Forty years at sea.","I only ever hit people who asked."],bad:"Well, shit."});k("Walt",70,"Lifeguard, 1974. Saved thirty-one.","m s2 swim:#d8302a cap:#d8302a side:#d8d4cc wrinkles medal",1,1.9,{kind:"sorry",in:"Up? \u2026You\u2019re sure it says up?",talk:["There were thirty-two."]});k("Ines",47,"Ran the red to get to the hospital.","f s4 coat:#7a4a5a long:#2a1c14 oneshoe",1,2.1,{kind:"sorry",in:"Did he\u2026 is my son\u2026",talk:["He was fine. He was fine by then.","The other car had a mom in it, too."]});k("Bernadette",63,"911 dispatcher. Twenty years.","f s6 cardigan:#4a6a8a phones afro:#8d8a86 mug",1,1.8,{kind:"sorry",in:"What\u2019s your emergency. Sorry. Habit.",talk:["I told her to stay on the line.","She stayed on the line."]});k("Curtis",36,"His brother asked for a ride. He said he was tired.","m s7 hoodie:#5a6a5a crop:#1a1616",1,2.3,{kind:"sorry",in:"I can stand. I don\u2019t need the bar.",talk:["I wasn\u2019t even that tired."]});k("Joanne",58,"Looked at her phone.","f s1 sweater:#8a9aa8 pants:#4a4a5a bob:#b5803c",1,2.6,{kind:"sorry",in:"Sorry. Sorry. Am I in the way?",talk:["It was a coupon."]});k("Gwen",66,"Told her mother the home was \u201Cjust for a week.\u201D","f s2 coat:#9a8a6a bob:#8d8a86 purse",1,1.7,{kind:"sorry",in:"Is it far?",talk:["She kept her coat on.","The whole first month."]});k("Marian",77,"In her sleep. On a Wednesday.","f s1 pajama:#c8d8e8 perm:#f2efe8 wrinkles",1,1.1,{kind:"sorry",in:"I should call him back.",talk:["My son called Tuesday.","I let it ring so he\u2019d think I was busy."]});k("Pete",45,"Firefighter. Everyone says he got everyone.","m s2 vest:#e8c02a coat:#3a3a32 hardhat:#c8202a stache",1,1.6,{kind:"sorry",in:"Anyone else in there?",talk:["There\u2019s a left and there\u2019s a right.","I went left."]});k("Hal",81,"Kept her room the same.","m s1 cardigan:#7a6a5a side:#f2efe8 book wrinkles",1,1.5,{kind:"sorry",in:"No rush.",talk:["She\u2019d have hated it.","She was done with horses by then."]});k("Andre",39,"Quit smoking on a Monday. It was a Thursday.","m s7 tee:#6a8aa0 crop:#1a1616 beard",1,.9,{kind:"sorry",in:"I was doing good.",talk:["My daughter made me a chart.","With stickers."]});k("Nadia",52,"Hospice nurse.","f s4 scrubs:#7a5a8a bun:#4a2f1c",1,1.2,{kind:"sorry",in:"You can hold my hand if you want. Everybody does.",talk:["I said \u201Csee you tomorrow\u201D to all of them."]});k("Arlo",74,"His wife did the driving. He did the navigating.","m s2 sweater:#6a7a4a cap:#8a7a5a glasses book",1,2,{kind:"sorry",in:"I can read a map.",talk:["I said left.","I said it with so much confidence."]});k("Tess",42,"Everyone brought food for a year.","f s1 cardigan:#5a5a6a long:#7a4e28 casserole",1,2.2,{kind:"sorry",in:"I still have everybody\u2019s dishes.",talk:["I was only inside for a second.","I was getting him the towel with the whale on it."]});k("Sgt. Lopez",41,"Brought eleven home. Took twelve.","m s4 uniform:#7a7050 beret:#3a4a3a crop:#1a1616 medal",1,2.4,{kind:"sorry",in:"I\u2019ll wait for the next one, sir.",talk:["He wasn\u2019t supposed to be on that truck.","He swapped with me. For a pudding."]});k("Ellen",60,"She was a good daughter. Ask anyone.","f s2 suit:#5a6a7a bob:#b5803c glasses",1,1.4,{kind:"sorry",in:"I\u2019m fine. How are you?",talk:["He asked if he was dying.","I said, \u201CDon\u2019t be silly.\u201D","He wanted to talk about it. I could tell."]});k("Barney",68,"School bus driver. Not one accident.","m s2 cardigan:#e8b03a cap:#e8b03a side:#8d8a86 glasses",1,1.3,{kind:"sorry",in:"Everybody sitting down?",talk:["There was a kid who never wanted to get off.","Every day. Last stop.","I\u2019d say, \u201CGo on, now.\u201D"]});k("Adrian",42,"Devoted husband.","m s2 suit:#4a5a7a parted:#2a1c14 bouquet",-1,.03,{kind:"charm",in:"There\u2019s been a mistake. Happens to me all the time.",talk:["She was going to leave anyway.","I just picked the day."],bad:"See? Lovely. Everyone\u2019s so trusting."});k("Celeste",36,"Youngest of five. Then of four. Then an only child.","f s1 dress:#f2efe6 long:#d9b25c flower blush",-1,.02,{kind:"charm",in:"I think I\u2019m on the wrong list!",talk:["It\u2019s so quiet now.","You\u2019d love it."],bad:"Oh, I\u2019m going to like it here."});k("Bryce",22,"Promising young man.","m s1 polo:#8ac0d8 shorts:#d88a8a parted:#d9b25c",-1,.02,{kind:"charm",in:"My dad\u2019s sorting this out.",talk:["I could\u2019ve lost my scholarship."],bad:"Told you. My dad."});k("Elaine",60,"Mother of the Year. She has the mug.","f s1 suit:#a0c0b0 bob:#b5803c mug pearls",-1,.04,{kind:"charm",in:"I\u2019m sure it\u2019s just a mix-up, sweetheart.",talk:["They don\u2019t call.","Children exaggerate."],bad:"I\u2019d like the names of everyone in charge."});k("Dr. Vance",50,"His patients never complained.","m s1 labcoat parted:#8d8a86 bowtie:#8a2a3a glasses",-1,.03,{kind:"charm",in:"Fascinating mechanism.",talk:["They couldn\u2019t, technically."],bad:"So many people. So relaxed."});k("Simon",47,"Sold a bridge. Twice. To the same orphanage.","m s2 suit:#c8a86a bowler:#8a6a3a goatee cane",-1,.05,{kind:"charm",in:"You have an honest face. Can I show you something?",talk:["They were going to lose it anyway.","Somebody was going to teach them."],bad:"Who owns this cloud? Does anyone own this cloud?"});k("Sage",34,"Wellness.","f s1 maxi:#f2ead8 long:#d9b25c chain mug flower",1,.02,{kind:"slick",in:"I\u2019m getting such good energy off this pulley.",talk:["I told them to stop their insulin.","The ones who got sick weren\u2019t open to it."],out:"Namaste. Who\u2019s your supplier?"});k("Grant",52,"There\u2019s a hospital wing with his name on it.","m s2 suit:#3a4a4a parted:#8d8a86",1,.03,{kind:"slick",in:"You should meet my foundation.",talk:["The river\u2019s a different department."],out:"What\u2019s the water situation up here?"});k("Julian",39,"Everybody loved Julian.","m s3 cardigan:#d8c8a8 curly:#4a2f1c wine",1,.01,{kind:"slick",in:"No, no, after you.",talk:["People love a victim.","I always made a very good one."],out:"You\u2019ve been wonderful. Truly. I\u2019ll remember you."});k("Mrs. Applewhite",79,"Foster mother to thirty.","f s1 dress:#a8b8d8 bun:#f2efe8 apron glasses cake",1,.02,{kind:"slick",in:"Bless your heart.",talk:["Four hundred a head.","You\u2019d be surprised how little they eat."],out:"Oh, it\u2019s clean. Good. I do like a clean house."});k("Camille",44,"Best friend anyone ever had. Four of them said so.","f s4 suit:#d8a04a afro:#4a2f1c lips heels",1,.02,{kind:"slick",in:"You\u2019re SO good at this.",talk:["I read her diary at the wedding.","She laughed! She had to. People were looking."],out:"I\u2019m going to know everybody by Friday."});k("Roland",65,"Whistleblower. On everyone else.","m s1 suit:#6a6a5a side:#d8d4cc glasses briefcase",1,.04,{kind:"slick",in:"I keep records.",talk:["I gave them names.","Most of them had done something."],out:"I\u2019ve started a list."});k("",39,"(He won\u2019t say.)","m s1 mime",0,.05,{name2:". . .",tag:"mime",in:". . .",talk:[". . .","(he is in a box)"],good:.6});k("",46,"(He really won\u2019t say.)","m s1 mime beret:#8a1a24",0,1.6,{name2:". . .",tag:"mime",in:". . .",talk:[". . .","(there is no box)"],good:-.8});k("Ernie",53,"He\u2019s still ticking. Someone should look at that.","m s2 vest:#4a4a3a tee:#8a8a7a cap:#4a4a3a bomb stache",-1,.5,{tag:"bomb",in:"So this is going to sound bad.",once:!0});k("Sleepy Joan",71,"Went to bed early.","f s2 pajama:#8a9ac8 night perm:#d8d4cc",1,.06,{tag:"sleeper",in:"zzz"});k("Marv",57,"Snored. She\u2019d warned him.","m s2 round pajama:#c8a0a0 night:#c86a5a stache",-1,.5,{tag:"sleeper",in:"zzz"});k("Balloon Lady",63,"Two hundred balloons. One lawn chair. Jet stream.","f s3 dress:#f2a03a curly:#a2401e balloon balloon2 lips",1,-.42,{tag:"balloon",in:"Whee!",out:"Is this the top? It feels like the top."});k("Slim",38,"Pickpocket. He has your watch.","m s4 coat:#3a3a2a beanie:#2a2a32 goatee",-1,.5,{tag:"thief",in:"You drop something?"});k("Baroness Ilsa",66,"Expected a private car.","f s1 ballgown:#3a2a6a tiara boa:#e8e0f0 bun:#d9b25c lips",1,.3,{tag:"vip",in:"I\u2019ll wait for an empty one."});k("Chaz",48,"Has a boat. Had a boat.","m s2 suit:#f2efe6 inner:#5ac0d8 captain shades martini",-1,.9,{tag:"vip",in:"Do you know who I am? Seriously. It\u2019s all a bit foggy."});k("Hiccup Bill",61,"Hiccups. Six years.","m s2 cardigan:#a88a5a side:#8d8a86",1,.06,{in:"Hic.",talk:["Hic.","\u2026","Oh my God. They stopped."]});var we={in:["Going up?","Is this the line?","I had a whole thing planned for Thursday.","My phone\u2019s at nine percent.","Did I leave the stove on?","This isn\u2019t how they drew it.","Nice hat.","Room for one more?","So that\u2019s that, then.","I was in the middle of something.","Do I need to sign anything?","Is there a bathroom?","I still had a coupon.","Watch the coat.","Who\u2019s going to feed the fish?","I was JUST getting good at sourdough.","It smells like a bank in here.","Hm. Shorter than I expected.","Well. Okay.","Do we tip you?"],op:["What\u2019d you do?","You ever get off this thing?","Which floor\u2019s yours?","How long have you been doing this?","You look like you\u2019re carrying something.","Who drives you?","You don\u2019t say much, do you."],up:["Oh, wow.","It smells like laundry.","My knees don\u2019t hurt.","Grandma?","Huh. No harps.","Is that my DOG?","I can see everything from here.","Somebody\u2019s making coffee.","I should\u2019ve been nicer to Greg. Hi, Greg.","Is this real? Don\u2019t answer.","There\u2019s a breeze!","Shoes off? Okay. Shoes off.","I know this song.","They kept a chair for me."],down:["Oh, come ON.","Is it always this warm?","Is that \u201CWonderwall\u201D?","There\u2019s a sign-in sheet.","It could be worse. Oh. No. There it is.","Do they validate?","I know that guy. I OWE that guy.","Who\u2019s Kyle?","It\u2019s a dry heat.","I\u2019d like to speak to\u2026 never mind.","Yep. That\u2019s about right.","Is there at least a window?","Fun fact? About ME?","Please don\u2019t make me clap."],stayup:["Don\u2019t tell anybody.","\u2026Seriously?","I\u2019m not going to ask.","I\u2019ll be so quiet.","You\u2019re going to get in trouble.","Okay. Okay! Okay.","Huh. Thanks."],staydown:["I think there\u2019s been a\u2026 okay. Okay.","My ticket says\u2026 oh.","Did I do something?","Is it because of the parking thing?"],liar:["This is OUTRAGEOUS.","I want a name. Give me your NAME.","You can\u2019t prove anything.","I know people upstairs!","Oh, it\u2019s like THAT."],fair:["Yeah. That\u2019s fair."],missed:["Oh.","No, it\u2019s fine.","I\u2019ll get the next one.","Come on, man.","\u2026okay.","You SAW me.","Every time."],hold:["HOLD THE DOOR!","Wait wait wait!","Hold it! Hold it!","Hold the door!","One more! One more!"],held:["Oh, thank you.","You\u2019re a saint. Are you a saint?","I didn\u2019t think you saw me.","Bless you.","Phew.","Nobody ever does that."],scared:["Whoa whoa whoa","AAAAAA","IS THIS SAFE","I ALREADY DIED ONCE","My STOMACH","WHEEE"],crowd:["Excuse me?","Is this thing broken?","I\u2019ve been here longer than her.","Unbelievable.","Is there a manager?","I could\u2019ve taken the stairs."],climb:["There was a mistake.","I just want to ask someone.","I don\u2019t think I\u2019m supposed to be down there.","It\u2019s me. It\u2019s me!","Please."],climbin:["You came back.","Oh, thank God.","I thought you were going to hit me again.","Okay. Okay. I\u2019m in."],fall:["I don\u2019t think I should be up there.","They were too nice.","It\u2019s okay. Let me go.","I kept waiting for someone to notice."],lighter:["Huh.","I never said that out loud before.","That\u2019s\u2026 better.","Thanks for stopping.","\u2026Okay. We can go.","Is it lighter in here?","I thought it\u2019d be worse, saying it."],party:["Hey, Hat!","It has WORDS?","Look who got out.","You held the door for me.","I know this one!","Is that you? You look lighter.","My knees are GREAT.","Who\u2019s driving?","We made banana bread.","Stay! There\u2019s dip.","I never dance. Look at me.","Best Sunday yet.","You remember me? I had the thing. With the thing.","Turn it UP."],stay:["No. I\u2019m good here.","I\u2019m doing the dishes.","Somebody has to stay.","You don\u2019t know what I did."]},gs={light:[["I liked most of it."],["I had a really good sandwich once. In Baltimore. I still think about it."],["I never finished the puzzle. It was mostly sky."],["I told my wife she was right. Eleven years late. She said, \u201CI know.\u201D"],["I used to sing in the car. Full voice. Windows up."],["I kept every birthday card. I don\u2019t know who\u2019s going to throw them out."],["My neighbor\u2019s got my drill.","He can keep it."],["I got to hold my granddaughter. Nine pounds. I counted her toes twice."],["I was picked last once and then I scored. Nobody else remembers it."],["I waved at a man I thought I knew.","We waved at each other for nineteen years."],["I saw a whale. Just the once."],["I had a dog named Steve."],["They say there\u2019s a bar in here. Between floors.","After closing. You have to be very, very still."],["I think I was happy on a Tuesday in 1991. The whole Tuesday."],["I learned to swim at sixty."]],heavy:[["I told everyone the dog ran away."],["I hit the mailbox. Then I said we should get a camera."],["I read the letter. I put it back. I never said I read the letter."],["I liked my sister\u2019s husband\u2019s cooking more than I liked my sister."],["I took the credit. He was right there.","He clapped."],["I said I was stuck in traffic.","I was in the driveway."],["I kept the wallet. I mailed back the pictures."],["She asked me if I was happy and I said \u201Csure.\u201D Sure."],["I let them think it was the new guy."],["I always say \u201Cthe accident.\u201D","I was driving."],["I never had a gluten thing."],["I told my brother Dad had asked for him, at the end.","Dad asked who won the Packers game."],["I laughed. Everyone was laughing. I looked right at her and I laughed."],["I bid against my own mother on eBay.","I knew it was her."]],sorry:[["I should have called."],["I said I\u2019d be right there."],["I keep thinking about the porch light. I turned it off. I always turn it off."],["If I\u2019d left five minutes later.","If I\u2019d left five minutes earlier."],["They all said there was nothing I could\u2019ve done.","You notice how fast they say it?"]],liar:[["I don\u2019t have to tell you anything."],["It was a different time."],["Why have we stopped? Why have we STOPPED?"],["There were two sides to it.","I was on both of them."],["Nobody was supposed to get hurt. Much."]],cold:[["You\u2019re very sweet to worry."],["Is this the part where I cry?"],["I\u2019ve always been a good sleeper."],["I don\u2019t think about it.","No, really. I don\u2019t."]],op:[["Can I tell you something? You look worse than I do."],["Who listens to you?"],["I talked to a guy on the stairs once. Best conversation I ever had."]]};var Dd={cap:4,doors:1,weight:1,you:1,ballast:0,magnet:1,perfect:1,fric:1,grav:1,up:1,fall:1,grip:1,fling:1,reach:1,vmax:1,vfall:1,bounce:0,brake:1,meter:1,expressT:9,dingCoin:0,keep:0,coins:1,party:3,talk:1,hurry:1,thump:1,gap:1,crowd:0,crowdT:13,calm:0,haggle:0,heard:0,short:0,trap:0,doorstop:0,know:0,scale:0,purse:0,pitch:1};function xi(i,t){let e={...Dd};for(let n of i)Oe[n.id]?.apply?.(e,t,n);return t?.express>0&&(e.vmax*=1.3,e.doors*=2.2,e.magnet*=1.5,e.fling*=1.15,e.grav*=.7),t?.night?.stats&&Object.assign(e,t.night.stats(e)||{}),e}var Nl=i=>(i?.people||[]).filter(t=>(t.st==="ride"||t.st==="board")&&!t.stay),Oe={bowling:{name:"Bowling Ball",does:"The car\u2019s heavier. Falls faster, hits harder.",from:"His average was 240. So was his cholesterol.",apply(i){i.ballast+=.55,i.vfall*=1.25,i.thump+=2}},helium:{name:"Helium Tank",does:"Everybody\u2019s a third lighter. Everybody sounds like that.",from:"For a party that went ahead.",odds:1.2,apply(i){i.weight*=.67,i.pitch*=1.6}},oil:{name:"Can of Oil",does:"Coasts further on a flick.",from:"It was never the hinge.",apply(i){i.fric*=.7,i.fling*=1.08}},brake:{name:"Handbrake",does:"Stops where you want it.",from:"From a \u201978 Datsun. It\u2019s why he\u2019s here.",apply(i){i.brake*=2,i.magnet*=1.3,i.grip*=1.2}},gum:{name:"Gum",does:"The car sticks to floors.",from:"Grape.",apply(i){i.magnet*=1.55,i.perfect*=1.35}},cable:{name:"Second Cable",does:"Heavy people don\u2019t slow you down on the way up.",from:"Somebody\u2019s got to ask what happened to the first one.",apply(i){i.up*=.45,i.grip*=1.15}},cutters:{name:"Bolt Cutters",does:"Fall like you mean it.",from:"What\u2019s the worst that could happen?",apply(i){i.fall*=1.7,i.vfall*=1.6}},chute:{name:"Used Parachute",does:"Falling is gentler. Heavy ones won\u2019t run away from you.",from:"Used once.",apply(i){i.fall*=.5}},candles:{name:"Roman Candles",does:"Flicks go a lot further.",from:"It\u2019s a boy.",apply(i){i.fling*=1.35,i.vmax*=1.25,i.reach*=1.1}},moots:{name:"Boon Moots",does:"Hit the bottom and bounce.",from:"That\u2019s what it says on the box.",apply(i){i.bounce=1.05}},dumbbell:{name:"Dumbbell (Left)",does:"Cancels out most of you.",from:"The right one\u2019s on five.",apply(i){i.you*=.25}},balloon:{name:"Balloon from 1987",does:"The car wants to go up.",from:"It got away once.",apply(i){i.ballast-=.45}},feather:{name:"Feather",does:"The lighter you are, the further you fly.",from:"From a scale in Egypt.",apply(i,t){let e=Math.max(0,.7-(t?.s?.you??.35));i.fling*=1+e*.7,i.vmax*=1+e*.6,i.fric*=1-e*.3}},anvil:{name:"Anvil",does:"Slam the bottom hard: 3 coins.",from:"ACME. He never saw the receipt.",apply(i){i.ballast+=.3,i.vfall*=1.2},dock(i,t,e,n){(n.buffer||0)>6&&i.coin(3)}},spring:{name:"Box Spring",does:"Slam the bottom hard and the Express meter jumps.",from:"Same mattress for thirty years.",dock(i,t,e,n){(n.buffer||0)>5&&i.addMeter(24)}},bunk:{name:"Bunk Bed",does:"Room for two more.",from:"They were both going to get the top.",odds:1.3,apply(i){i.cap+=2}},shoehorn:{name:"Shoehorn",does:"On and off twice as fast.",from:"Getting people into small places since 1902.",apply(i){i.doors*=2}},hbell:{name:"Front Desk Bell",does:"Everyone in the lobby hurries.",from:"He rang it once. That\u2019s all it took. Once.",apply(i){i.hurry*=1.8,i.doors*=1.15}},shoes:{name:"Elevator Shoes",does:"Everyone will get off one floor early.",from:"He was five-six. He was five-six and a half.",apply(i){i.short=1}},trap:{name:"Trapdoor",does:"Tap somebody while you\u2019re moving. Direct route down.",from:"Community theater.",apply(i){i.trap=1}},bear:{name:"Load-Bearing Bear",does:"The lobby holds three more. Do not remove.",from:"There used to be two. Don\u2019t ask about the east wing.",apply(i){i.crowd+=3}},mirror:{name:"Mirror",does:"People wait longer when they can look at themselves.",from:"This is true. It\u2019s why elevators have them.",apply(i){i.crowdT+=7}},whoopee:{name:"Whoopee Cushion",does:"Every time somebody gets on, the lobby cheers up.",from:"He was buried with the other one.",board(i){i.crowdT=Math.max(0,i.crowdT-1.6),i.emit("fart")}},wetfloor:{name:"Wet Floor Sign",does:"People arrive more carefully.",from:"It was in the closet. That was the problem.",apply(i){i.gap*=1.22}},doorstop:{name:"Door Stop",does:"You can\u2019t leave while somebody\u2019s running for it.",from:"It was under there the whole time.",apply(i){i.doorstop=1}},recorder:{name:"Flight Recorder",does:"Lose the lobby once. It doesn\u2019t count.",from:"They should make the whole plane out of it.",odds:.8,apply(i,t,e){e.k||(i.spare=e)}},jar:{name:"Jar of Pennies",does:"A coin for every perfect stop.",from:"For the eyes.",apply(i){i.dingCoin+=1}},tips:{name:"Tip Jar",does:"Everyone pays half again.",from:"\u201CCollege fund.\u201D He was sixty.",apply(i){i.coins*=1.5}},dice:{name:"Fuzzy Dice",does:"Some tip nothing. Some tip triple.",from:"He had a system.",out(i,t,e,n){if(n){let s=i.rnd();s<.34?i.coin(4,t):s<.6&&i.s.coins>0&&i.coin(-1,t)}}},disco:{name:"Disco Ball",does:"On a streak of four, everybody dances. And tips.",from:"It fell in 1979. They left it up for the look.",out(i,t,e,n){n&&i.chain>=4&&i.coin(2,t)}},hairshirt:{name:"Hair Shirt",does:"The heavier you are, the more they tip.",from:"Dry clean only.",apply(i,t){i.coins*=1+Math.max(0,t?.s?.you??.35)*1.3}},axe:{name:"Fire Axe",does:"Climbers are worth four.",from:"Break glass. Somebody did.",week:2,apply(i){i.thump+=3}},photo:{name:"Family Photo",does:"Hear somebody out and they leave three more.",from:"Nobody knows who they are.",apply(i){i.heard+=3}},coupon:{name:"Expired Coupon",does:"Everything else in the box costs less.",from:"She knew. She wanted to see if they\u2019d say something.",apply(i){i.haggle+=5}},fork:{name:"Pitchfork",does:"Carry only DOWN tickets: tips double.",from:"Souvenir shop.",out(i,t,e,n){n&&e<0&&!Nl(i).some(s=>s.tk>0)&&i.coin(1,t)}},halo:{name:"Cracked Halo",does:"Carry only UP tickets: the car flies.",from:"He sat on it.",apply(i,t){let e=Nl(t);e.length&&e.every(n=>n.tk>0)&&(i.grav*=.35,i.vmax*=1.25,i.fling*=1.15)}},trophy:{name:"Participation Trophy",does:"A sloppy stop doesn\u2019t end the streak. Usually.",from:"Eleventh place.",apply(i){i.keep=.65}},radio:{name:"Transistor Radio",does:"The Express meter fills faster.",from:"It only gets the one station.",apply(i){i.meter*=1.5}},watch:{name:"Gold Watch",does:"Start every night on Express.",from:"Forty-one years. And a sheet cake.",night(i){i.express=7,i.emit("express")}},pacemaker:{name:"Pacemaker",does:"Every ten seconds it catches. That stop is perfect.",from:"Still going.",tick(i,t,e){e.k+=t,e.k>=10&&!i.pace&&(i.pace=e,i.emit("pace"))}},screen:{name:"Confessional Screen",does:"Stop between floors and they talk twice as fast.",from:"Heard everything. Kept none of it.",apply(i){i.talk*=2}},tissues:{name:"Box of Tissues",does:"The whole ride, people get a little lighter.",from:"Two left.",tick(i,t){for(let e of Nl(i))e.w>.08&&!["liar","charm","slick"].includes(e.kind)&&(e.w=Math.max(.08,e.w-t*.09))}},ouija:{name:"Ouija Board",does:"It knows which tickets are wrong.",from:"It spelled out \u201CSORRY, WRONG HOUSE.\u201D",odds:.8,apply(i){i.know=1}},scale:{name:"Bathroom Scale",does:"Puts a number on it.",from:"She threw it out a window. It landed on him.",apply(i){i.scale=1}},bone:{name:"Dog Biscuit",does:"People weigh less around a dog. If there\u2019s a dog.",from:"Somebody\u2019s waiting for this.",apply(i,t){i.weight*=(t?.people||[]).some(e=>e.d==="soup"&&e.st==="ride")?.6:.88}},suitcase:{name:"Somebody Else\u2019s Suitcase",does:"There are two things in it.",from:"It looked just like his.",odds:.8,take(i){for(let t=0;t<2;t++){let e=new Set(i.s.items.map(s=>s.id)),n=Object.keys(Oe).filter(s=>!e.has(s)&&!Oe[s].hidden&&!["suitcase","paw","coupon"].includes(s)&&(Oe[s].week||1)<=i.s.week);n.length&&i.gain(n[Math.floor(i.rnd()*n.length)])}i.emit("gift",{ids:i.s.items.slice(-2).map(t=>t.id)})}},paw:{name:"Monkey\u2019s Paw",does:"Take everything in the box. You\u2019ll feel it.",from:"One finger left.",odds:.7,take(i){i.you(.18);for(let t of i.offers||[])t.gone||(t.gone=!0,t.id!=="paw"&&i.gain(t.id))}},purse:{name:"Nana\u2019s Purse",does:"When it\u2019s Monday again, you still have whatever you found last.",from:"Butterscotch. A tissue. A knife.",apply(i){i.purse=1}},umbrella:{name:"Little Paper Umbrella",does:"Once a night, when the lobby runs out of patience, it finds a little more.",from:"You\u2019ve never been there. It isn\u2019t there.",hidden:!0,apply(i,t,e){!e.k&&!i.spare&&(i.spare=e)},night(i,t){t.k=0}},moon:{name:"The Moon",does:"Nobody weighs anything near it.",from:"You ain\u2019t seen nothin\u2019.",hidden:!0,apply(i){i.weight*=.12,i.you*=.3}}};var qn=[{name:"Table Nine",how:"The oysters.",who:[["Claire",44,"Had six.","f s2 dress:#2a4a5a bob:#4a2f1c pearls wine",1,.06,{in:"They tasted FINE."}],["Nigel",47,"Had Claire\u2019s.","m s2 suit:#4a4a5a side:#8d8a86 glasses",1,.07,{in:"I was being a gentleman."}],["June",71,"Sent them back. Ate the new ones.","f s1 round dress:#8a5a7a perm:#d8d4cc purse wrinkles",1,.06,{in:"I said something. I always say something."}],["Toby",39,"Had the chicken. Choked laughing at everybody.","m s3 sweater:#c86a4a curly:#2a1c14 beard",1,.12,{in:"I\u2019m not proud of it."}],["Renata",58,"\u201CThey\u2019re supposed to smell like that.\u201D","f s4 dress:#a8241c bun:#1a1616 lips wine",1,1.3,{kind:"sorry",in:"I\u2019ve had them in France.",talk:["I ordered for the table.","I always order for the table."]}],["Your Server, Derek",24,"Knew.","m s2 vest:#2a2a32 bowtie shirt apron:#1a1a1e parted:#7a4e28",-1,1.8,{in:"Can I start you off with some\u2026 no.",talk:["I needed the table back."]}]]},{name:"The 8:15",how:"The driver waved at somebody.",who:[["Irma",77,"Had exact change.","f s5 coat:#5a7a6a sunhat perm:#8d8a86 purse wrinkles",1,.04,{in:"Does this one stop at Fourth?"}],["Devon",19,"Had headphones in. Has headphones in.","m s7 hoodie:#3a5a8a phones crop:#1a1616",1,.05,{in:"What?",out:"What?"}],["Mrs. Park",64,"Had just gotten a seat.","f s2 coat:#a87a4a bob:#1a1616 bag",1,.05,{in:"I stood for eleven stops."}],["Tomas",33,"Was going to quit today.","m s4 shirt:#8ab0c0 tie:#4a4a5a parted:#1a1616 briefcase",1,.08,{in:"I had the email written.",talk:["It was a really good email."]}],["Backpack Guy",26,"Never took it off. It saved him. Briefly.","m s2 tee:#5a8a5a beanie:#c8643a beard:#a2401e bag",-1,.35,{in:"Oh, was that your face?"}],["Leroy",55,"Drove. Waved.","m s6 big uniform:#3a5a7a cap:#3a5a7a stache",-1,2.4,{kind:"fair",in:"Watch your step, please.",talk:["It was my wife.","She was just out for a walk.","I was so happy to see her."]}]]},{name:"Trust Fall",how:"Regional sales. Rooftop bar.",who:[["Brent",41,"\u201CNobody\u2019s going to let go, guys.\u201D","m s2 polo:#3a7ab0 pants:#c8b48a pomp:#7a4e28 goatee",-1,.9,{in:"Great energy, everybody."}],["Diane",36,"Caught Gary.","f s4 suit:#7a4a6a pony:#2a1c14",1,.06,{in:"I had him. I absolutely had him."}],["Gary",52,"Was caught by Diane.","m s2 huge shirt:#e8e0d0 tie:#a83a3a side:#8d8a86",1,.3,{in:"Sorry, Diane.",tag:"huge"}],["Sanjay",29,"Was taking the photo. \u201COne step back.\u201D","m s5 shirt:#d8a04a parted:#1a1616 camera",1,.07,{in:"It\u2019s actually a really good photo."}],["Lynette",48,"Wasn\u2019t with them. Was walking underneath.","f s2 coat:#4a6a5a curly:#a2401e umbrella",1,.05,{in:"I don\u2019t even WORK in sales."}]]},{name:"Book Club",how:"The cheese board. Nobody\u2019d read the label. Or the book.",who:[["Carol",61,"Hosted.","f s2 cardigan:#c86a5a pants:#5a5a4a bob:#d9b25c apron cheese",1,.05,{in:"There\u2019s more dip!"}],["Linda",59,"Saw the movie.","f s1 sweater:#6a8aa8 perm:#b5803c glasses popcorn",1,.05,{in:"The house is bigger in the movie."}],["Naomi",48,"Read the last page.","f s6 dress:#5a8a6a braids:#1a1616 book glasses",1,.05,{in:"Oh, I know how this ends."}],["Maureen",66,"Read a different book. Loved it.","f s2 round cardigan:#8a7ab0 bun:#8d8a86 book",1,.05,{in:"So when does the submarine come in?"}],["Bette",70,"Was here for the wine.","f s1 maxi:#a83a5a beehive:#a2401e wine lips",1,.05,{in:"What book?"}],["Glenn",63,"Carol\u2019s husband. Came down for one cracker.","m s2 robe:#4a6a5a comb:#8d8a86 glasses",1,.06,{in:"I heard \u201Cbrie.\u201D"}]]},{name:"The Reunion",how:"The potato salad sat out.",who:[["Uncle Don",62,"\u201CMayo\u2019s basically vinegar.\u201D","m s2 round tee:#e8b03a apron:#c8402a cap:#3a5a8a stache beer",-1,.5,{in:"I\u2019ve eaten worse."}],["Aunt Pat",60,"Made it.","f s2 apron:#7ab0a0 dress:#e8a0a0 perm:#b5803c casserole",1,1.9,{kind:"sorry",in:"Did anybody NOT have the potato salad?",talk:["It was Mom\u2019s recipe.","Mom always said, \u201CPut it on ice.\u201D"]}],["Cousin Ray",34,"Seconds.","m s2 big tank:#5a7ab0 shorts:#c8b48a mullet:#7a4e28 fork",1,.08,{in:"Is there any left?"}],["Ray\u2019s Girlfriend",30,"Had just met everybody.","f s3 dress:#f2c84a long:#2a1c14 blush",1,.05,{in:"They seem really nice."}],["Great-Gram",97,"Had already survived four of those.","f s2 cardigan:#a8b8d8 bun:#f2efe8 cane wrinkles short glasses",1,.03,{in:"Fifth time\u2019s the charm."}]]},{name:"The Improv Troupe",how:"Somebody said \u201CYes, and.\u201D",down:-5,who:[["Josh",28,"\u201CYes.\u201D","m s2 shirt:#7ab05a bowtie:#c8302a parted:#7a4e28 glasses",-1,.3,{in:"Yes!"}],["Becca",27,"\u201CAnd.\u201D","f s1 overalls:#c87a3a tee:#f2efe6 bangs:#1a1616",-1,.3,{in:"And!"}],["Zach",31,"Was being a train. On a\u2026","m s3 hoodie:#3a3a42 short:#2a1c14 beard bandage",-1,.3,{in:"Chugga chugga."}],["Theo",26,"Still in the scene.","m s5 tee:#8a5ab0 pants:#2a2a32 spiky:#1a1616",-1,.3,{in:"(He\u2019s being a door.)"}],["Marguerite",45,"Drove the actual train.","f s2 uniform:#4a5a6a cap:#4a5a6a bun:#4a2f1c",1,2.2,{kind:"sorry",in:"Is he\u2026 did he get out of the way?",talk:["There was a man on the tracks.","He was going \u201Cchoo choo.\u201D"]}]]},{name:"The Fellowship of the Ascending Light",how:"They had the date right.",who:[["Father Zed",52,"Tripped on the robe. Hadn\u2019t drunk his.","m s1 robe:#f2ead8 long:#d8d4cc bigbeard:#d8d4cc chain",-1,.02,{kind:"charm",in:"I\u2019ll explain everything when we land.",talk:["Somebody had to stay behind and do the books."],bad:"Is there a tax-exempt entrance?"}],["Sunbeam",23,"Packed sandwiches for the trip.","f s1 robe:#f2ead8 long:#d9b25c flower sandwich",1,.04,{in:"Is this the ship?",out:"It\u2019s nicer than the pamphlet!"}],["Sister Plum",40,"Signed over the house.","f s4 robe:#f2ead8 bob:#2a1c14 flower",1,1.1,{kind:"sorry",in:"He said no luggage.",talk:["My sister drove nine hours to get me.","I wouldn\u2019t come to the door."]}],["Brother Oak",35,"Came for the bread.","m s2 big robe:#f2ead8 bun:#7a4e28 beard:#7a4e28",1,.06,{in:"It was REALLY good bread."}],["Steve",29,"First day.","m s3 robe:#f2ead8 crop:#4a2f1c name",1,.05,{in:"They said there\u2019d be an orientation."}]]},{name:"The Marching Band",how:"Level crossing. They kept time.",who:[["Howie",20,"Tuba. Couldn\u2019t turn his head.","m s2 round uniform:#2a4a9a top phones",1,.16,{in:"Oom."}],["Pippa",20,"Piccolo. Heard it coming. Nobody heard her.","f s1 uniform:#2a4a9a top pigtails:#d9b25c glasses",1,.05,{in:"I SAID."}],["Nora",19,"Cymbals. Went out on the beat.","f s7 uniform:#2a4a9a top braids:#1a1616",1,.05,{in:"Did you hear that? PERFECT."}],["Kimmy",20,"Color guard. Stuck the toss.","f s4 uniform:#2a4a9a pony:#1a1616 cane sash",1,.05,{in:"Did it land? Tell me it landed."}],["Drew",21,"Drum major. \u201CIt\u2019ll stop for us.\u201D","m s2 uniform:#c8302a top medal parted:#4a2f1c",-1,2.2,{kind:"fair",in:"Eyes front.",talk:["They were looking at me.","That\u2019s the whole job. They look at you."]}]]},{name:"The Haunted House",how:"Fire department fundraiser. The fire was real.",who:[["Norm",38,"Ghost. Everyone said how realistic.","m s2 sheet",1,.05,{in:"Boo. Sorry. Habit."}],["Jolene",45,"Witch. It was her cauldron.","f s2 dress:#1a1a1e witch long:#4a7a3a mole",1,1.4,{kind:"sorry",in:"It was dry ice! It\u2019s supposed to be ICE!",talk:["I wanted it to bubble more."]}],["Ricky",30,"Clown. Nobody went back for the clown.","m s1 clownface curly:#e33 vest:#e8b03a balloon",1,.07,{in:"I was YELLING.",talk:["I was yelling the whole time.","They clapped."]}],["Alan",50,"Mummy. Extremely flammable.","m s1 mummy",1,.06,{in:"It said \u201Cflame retardant.\u201D It meant \u201Cslow.\u201D"}],["Chief Barry",57,"Ran the fog machine.","m s2 big coat:#3a3a32 hardhat:#c8202a bigstache:#8d8a86 axehead",-1,2,{kind:"fair",in:"Women and ghouls first.",talk:["The alarm went off.","I said, \u201CNice touch.\u201D"]}]]},{name:"The Wedding",how:"\u201CTill death.\u201D Then the chandelier.",who:[["Amber",29,"Bride. Got through the vows.","f s2 bride veil bun:#a2401e bouquet lips",1,.05,{in:"It still counts."}],["Eli",30,"Groom. Cold feet. Then the rest.","m s2 tux parted:#4a2f1c flower",1,.09,{in:"Honey, I\u2019m going up too, right? Honey?"}],["Cynthia",57,"Mother of the groom. Wore white.","f s1 ballgown:#f6f2ea tiara bob:#d9b25c pearls lips",-1,.6,{in:"It\u2019s IVORY."}],["Duncan",31,"Best man. Minute nine of the toast.","m s3 tux crop:#2a1c14 martini mic",-1,.3,{in:"Webster\u2019s defines \u201Celevator\u201D\u2026"}],["Kelsey",29,"Stood up at \u201Cspeak now.\u201D Right under it.","f s4 dress:#c8202a long:#1a1616 heels",1,.5,{in:"I just had ONE thing to say.",talk:["I was only going to say \u201Ccongratulations.\u201D"]}]]},{name:"The Workplace Safety Summit",how:"The banner fell.",who:[["Dr. Okafor",50,"\u201CIn conclusion.\u201D","f s7 suit:#3a6a7a afro:#2a1c14 mic glasses",1,.05,{in:"I had two more slides."}],["Randall",44,"\u201CMore of a comment than a question.\u201D","m s2 shirt:#a8b88a tie:#6a4a3a side:#7a4e28 glasses",-1,.35,{in:"So this is less of a question."}],["Lori",39,"Front row. Lanyard.","f s2 cardigan:#5a7ab0 pants:#4a4a5a bob:#b5803c name bag",1,.06,{in:"We still get the credit hours, right?"}],["Tad",27,"Ran for the fire exit. It was a photo of a fire exit.","m s2 vest:#e8702a hardhat:#f2c230 tee:#e8e0d0 name",1,.06,{in:"It was a very good photo."}],["Hollis",61,"Hung the banner.","m s6 overalls:#4a5a6a tee:#c8c0b0 crop:#8d8a86 ladder",-1,2.1,{kind:"fair",in:"I\u2019ll stand in the back.",talk:["It called for four screws.","I had four. It was almost lunch."]}]]},{name:"The Protest",how:"Both sides. One sinkhole.",who:[["Petra",26,"Had a sign. It was a good sign.","f s1 overalls:#5a7a4a tee:#e8c86a bob:#5a3a8a sign",1,.05,{in:"I\u2019m not riding with HIM.",out:"He\u2019s on MY floor?"}],["Warren",58,"Had a different sign.","m s2 vest:#6a6a4a tee:#e8e0d0 cap:#3a4a7a stache sign",1,.05,{in:"I\u2019m not riding with HER.",out:"Oh, you have GOT to be\u2026"}],["Indigo",22,"Livestreaming from the moral high ground. It gave way.","f s3 hoodie:#3a3a8a mohawk:#3ad0a0 selfie",1,.12,{in:"Chat, are we cooked?"}],["Murray",61,"Was looking for parking.","m s2 polo:#8a8a6a pants:#6a5a4a comb:#8d8a86 glasses",1,.04,{in:"Do you validate?"}],["Officer Trujillo",37,"Had just told everyone to calm down.","m s4 cop crop:#1a1616",1,.06,{in:"Is everybody calm?"}]]},{name:"The Content House",how:"The waterfall was \u201Cclosed.\u201D",who:[["Ashlynn",24,"Got the shot.","f s1 swim:#f2559a long:#d9b25c selfie lips",-1,.25,{in:"What\u2019s the Wi-Fi?"}],["Jaxon",26,"Was the shot.","m s2 shorts:#5ac0e0 tank:#f2efe6 mullet:#7a4e28 shades",-1,.25,{in:"Did you get my good side?"}],["Bri",25,"\u201CNobody\u2019s ever died here.\u201D","f s5 swim:#f2c230 bun:#1a1616 shades drink",-1,.4,{in:"Okay. So. Update."}],["Margot",22,"Unpaid assistant. Was holding everybody\u2019s phones.","f s2 tee:#8a8a92 shorts:#3a4a6a pony:#a2401e phone bag",1,.05,{in:"I know so many passwords."}],["Ranger Bill",60,"Put up the sign.","m s2 uniform:#6a7a4a sunhat bigstache:#8d8a86 sign",1,1.7,{kind:"sorry",in:"You folks can\u2019t be in\u2026 oh.",talk:["It was a good sign.","I should\u2019ve made it bigger."]}]]},{name:"The Polar Bear Swim",how:"There was one.",who:[["Ingrid",55,"First in.","f s1 swim:#c8302a pompom:#f2efe6 bob:#d9b25c",1,.05,{in:"Refreshing!"}],["Anders",57,"Thought he was faster than Ingrid.","m s1 swim:#2a4a8a pompom:#e8b03a beard:#d9b25c",1,.3,{in:"She lied about her time."}],["Hugo",31,"\u201CPlay dead!\u201D Committed.","m s2 towel:#5ac0a0 swim beanie:#c8643a goatee",1,.06,{in:"It works on the OTHER kind."}],["Tove",68,"Every January. Swore it was good for you.","f s1 swim:#5a3a8a pompom:#e8557a wrinkles robe:#e8e0f0",1,.05,{in:"My circulation is incredible."}],["Millie",26,"\u201CEverybody get a little closer.\u201D","f s4 coat:#e8a04a beanie:#5a7ab0 camera long:#2a1c14",1,.8,{kind:"sorry",in:"One more. Just one more.",talk:["I thought it was somebody\u2019s dog."]}]]},{name:"The Office Christmas Party",how:"The punch. Then the copier. Then the roof.",who:[["Meredith",45,"HR. Had been about to say something.","f s2 suit:#5a4a5a bun:#7a4e28 glasses clipboard",-1,.4,{in:"I\u2019m documenting this."}],["Caleb",21,"Intern. Did what he was told.","m s2 elf",1,.05,{in:"Is this part of the internship?"}],["Jerry",51,"Accounts payable. Was Santa. Took it seriously.","m s2 round santa",1,.06,{in:"Everybody gets ONE."}],["Mr. Strand",58,"\u201CYour bonus is the punch.\u201D","m s1 suit:#2a3a3a tie:#c8302a party side:#d8d4cc wine",-1,.9,{in:"We\u2019re a family here."}],["Imani",34,"Was picking up her coat.","f s7 uglysweater long:#1a1616 bag",1,.05,{in:"I was THIS close to the door."}]]},{name:"The S\xE9ance",how:"It worked.",who:[["Madame Odette",66,"Nobody was more surprised.","f s2 maxi:#5a2a6a bandana:#a8241c curly:#1a1616 chain lips",-1,.4,{in:"I have been making this up since 1988."}],["Hugh",61,"Had been moving the table with his knee.","m s2 cardigan:#7a5a3a side:#8d8a86 stache",-1,.3,{in:"Only the FIRST time."}],["Prudence",72,"Asked where he hid the money.","f s1 dress:#4a4a6a veilblack bun:#d8d4cc pearls wrinkles",1,.3,{in:"He said \u201Cunder the.\u201D Under the WHAT, Albert?"}],["Winifred",69,"Broke the circle to scratch her nose.","f s5 cardigan:#5a8a8a perm:#d8d4cc glasses",1,.06,{in:"It itched!"}],["Albert",80,"Had already been. They called him back.","m s1 suit:#8a8a92 comb:#f2efe8 wrinkles cane",1,.03,{in:"I was ALREADY UP THERE.",out:"Same chair. Good."}]]},{name:"Lab Four",how:"\u201CIt says do not mix.\u201D",who:[["Dr. Singh",41,"Mixed.","f s5 labcoat goggles bun:#1a1616",1,.2,{in:"We\u2019ll need to replicate that."}],["Hannah",33,"Postdoc. Hadn\u2019t slept since the grant.","f s1 labcoat wild:#7a4e28 mug glasses",1,.06,{in:"Is there a bed? I\u2019ll take any bed."}],["Leo",26,"Grad student. Was the control group.","m s3 tee:#5a6a8a curly:#2a1c14 name bandage",1,.05,{in:"Nothing happened to me until something did."}],["Mia",20,"Undergrad. \u201CIs it supposed to be purple?\u201D","f s4 labcoat pony:#2a1c14 goggles",1,.05,{in:"I asked. I want it on record that I asked."}],["Reviewer Two",58,"Wasn\u2019t there. Choked on his coffee. Had comments.","m s2 cardigan:#6a5a4a bowtie side:#8d8a86 glasses mug",-1,.7,{fl:-2,in:"Did the authors consider the stairs?",talk:["I asked them to cite me.","I always ask them to cite me."]}]]},{name:"The Raid",how:"\u201CThey can\u2019t stop all of us.\u201D They could.",who:[["Dylan",19,"Ran with his arms back.","m s2 hoodie:#e8702a headband:#2a3a7a spiky:#d9b25c",1,.06,{in:"I was SO aerodynamic."}],["Big Terry",46,"Brought a lawn chair. And a cooler.","m s2 big tank:#e8e0d0 cowboy bigbeard:#a2401e beer shades",1,.1,{in:"Is this the tour?"}],["Moth",23,"Posted it as a joke.","f s1 hoodie:#2a2a32 bangs:#5a3a8a glasses phone",-1,1.7,{kind:"fair",in:"lol. Sorry. Sorry.",talk:["Two million people clicked \u201Cgoing.\u201D","I thought that was the joke."]}],["Private Ellison",20,"Tripped on Terry.","m s6 uniform:#c8b48a hardhat:#8a7a5a boots",1,.05,{in:"Sir, this is a restricted\u2026 elevator."}],["Glorp","4,102","He was almost out.","o skin:#9ad08a tiny bald nude",1,.02,{in:"(He presses all the buttons with his mind.)",tag:"buttons",out:"(He waves with everything.)"}]]}],wn={};qn.forEach((i,t)=>{i.k=t,i.ids=i.who.map(([e,n,s,a,r,o,l={}],h)=>{let c=`g${t}-${h}`,f=l.kind?{charm:-1.6,sorry:1.4,fair:1}[l.kind]:r>0?.5:-.35;return wn[c]={id:c,name:e.toUpperCase(),age:n,how:s,look:a,dir:r,w:o,good:f,guest:t,...l},c})});var Kc=(i,t)=>({on(e,n){n.fixed=!0,n.cue=0},ride(e,n,s){for(e.lift.docked!==null&&n.cue===0&&n.rideT<6&&!this.now&&(n.rideT=Math.min(n.rideT,1.4));n.cue<i.length&&n.rideT>i[n.cue][0];){let a=i[n.cue++];a[1]&&e.line(n,a[1],a[2])}n.cue>=i.length&&n.rideT>i[i.length-1][0]+(this.wait??1.4)&&!n.finished&&(n.finished=!0,t?.(e,n))}}),Ld=(i,t)=>{t.st="yank",t.y=i.lift.y,t.t=0,t.slot=-1,i.left=Math.max(0,i.left-1),i.coin(3,t),i.emit("yank",{p:t})},Ul="m s2 tee:#e8a04a pants:#4a5a7a parted:#a2401e freckles",ys=(i,t,e,n,s)=>({id:"todd"+i,name:"TODD",age:i<6?34:35,how:t,look:Ul+" "+e,dir:1,w:.06,good:1,story:1,...Kc([...n,[n[n.length-1][0]+2.6,s,1.2]],Ld),wait:.7}),Ce={todd1:ys(1,"Grape.","",[[.2,"Is this the thing? Is this it?"],[2.6,"Huh. It\u2019s a lot nicer than I\u2026"]],"Oh! They got me! BYE!"),todd2:ys(2,"A different grape.","",[[.2,"Hey! Hat! It\u2019s me. Todd. Grape guy."],[2.9,"It\u2019s fine. Give it a second."]],"There it is."),todd3:ys(3,"Skydiving. The backup opened. Eventually.","helmet:#e0352f parachute",[[.2,"What\u2019s up, Hat."],[2.2,"The EMT says hi. I told her about you."]],"Same time next week!"),todd4:ys(4,"It was a small bear.","bandage cast",[[.2,"It was a SMALL bear."],[2.5,"Kit\u2019s on tonight. The EMT. She laughs at all my stuff."]],"That\u2019s her!"),todd5:ys(5,"Archery. He was holding the apple.","arrow",[[.2,"We\u2019ve been on three dates."],[2.6,"I\u2019ve only died at two of them."]],"Gotta go!"),todd6:ys(6,"Swallowed the ring.","suit:#3a4a6a bouquet",[[.2,"So, funny story."],[2.2,"She doesn\u2019t know there IS a ring."]],"Wish me luck!"),todd7:{id:"todd7",name:"TODD",age:35,how:"",look:Ul,dir:1,w:.06,good:1,story:1,...Kc([[.6,"Hey, Hat."],[3.2,"Any second now."],[8.4,"She\u2019s good. She\u2019s really good. Give it a second."],[15,"\u2026"],[19,"Huh."],[22,"Okay."],[25,"Could we just ride around for a while?"]],(i,t)=>{i.s.flags.todd=1,xs(i,t,"todd"),i.left=Math.max(0,i.left-1),i.emit("stays",{p:t})}),talk:["She did everything right.","If she ever comes through here. Tell her that."]},todd:{id:"todd",name:"TODD",age:35,how:"He\u2019s just riding around.",look:Ul,dir:1,w:.06,good:1,story:1,stay:1,talk:["You ever think about getting out?","I could drive this thing."]},soup:{id:"soup",name:"SOUP",age:14,how:"Waited until everybody was home.",look:"dog",dir:1,w:-.1,good:2,story:1,stay:1,on(i,t){t.fixed=!0,i.s.flags.soup=1,xs(i,t,"soup"),i.left=Math.max(0,i.left-1),i.emit("stays",{p:t})},talk:["(He leans on your leg.)"]},wendell:{id:"wendell",name:"WENDELL",age:71,how:"Heart. It had been a while coming.",look:"m s2 coat:#6a5a3a cap:#5a6a4a side:#d8d4cc glasses wrinkles leash",dir:-1,w:3.1,kind:"fair",good:2,story:1,in:"Down. Yep.",on(i,t){let e=i.people.find(n=>n.d==="soup"&&n.st==="ride");e&&(t.met=1,i.emit("soupjoy",{p:t,d:e}),i.people.forEach(n=>{n===t&&(n.say=null)}),i.line(t,"\u2026Soup?",2.4))},talk:["I had him put down on a Tuesday.","He could hardly stand. He got up when I got the leash.","He thought we were going to the park."],off(i,t,e){let n=i.people.find(s=>s.d==="soup"&&s.st==="ride");return n&&(i.s.flags.soup=2,Object.assign(n,{stay:!1,fixed:!1,st:"exit",f:e,x:3,z:-.55,tx:4.6,tz:-.6,t:0,slot:-1,d:"soup",visit:!1,counted:!0,w:-.1}),i.move_in(n,e)),e===3&&n?(i.s.flags.park=1,i.you(-.1),i.line(t,"Oh.",2.2),i.emit("park",{p:t,d:n})):i.line(t,e<0?"C\u2019mon, buddy.":"Come on, Soup.",2),i.left=Math.max(0,i.left-1),t.counted=!0,i.done++,i.move_in(t,e),i.s.n[e>0?"up":"down"]++,i.live(),i.emit("out",{p:t,f:e,right:!0,n:0,why:""}),!0},home:["Look at him go.","He\u2019s got a new ball.","Twenty more minutes, bud."]},russell:{id:"russell",name:"RUSSELL",age:62,how:"Everyone says it wasn\u2019t his fault.",look:"m s2 big shirt:#7a8a9a pants:#5a4a3a side:#8d8a86 stache",dir:1,fl:2,w:2.5,kind:"sorry",good:2,story:1,in:"Sorry. \u2019Scuse me. Sorry.",out:"This can\u2019t be\u2026 okay. Sorry. Okay.",talk:["My brother worked for me.","I told him the scaffold was fine.","I\u2019d stood on it myself. That morning."],home:["I\u2019m good. Doing the dishes.","Sorry, am I in the way?","You need anything? I can get it."],off(i,t,e){let n=e>0&&!i.s.flags.dani&&lr(i,"dani")===e&&i.people.find(s=>s.d==="dani"&&s.st==="home");n&&(i.s.flags.dani=1,jc(i,n,t,e))}},dani:{id:"dani",name:"DANI",age:36,how:"Aneurysm. In the middle of a joke.",look:"f s2 overalls:#5a7a5a tee:#e8c86a pony:#7a4e28 hardhat:#f2b71c",dir:1,fl:2,w:.1,good:2,story:1,in:"Did my dad come through here? Big guy. Apologizes a lot.",talk(i){return lr(i,"russell")<0?["He thinks it was him. It was a bolt.","One bad bolt. The inspector showed us.","I was waiting to tell him till he could hear it.","\u2026Where is he?"]:["He thinks it was him. It was a bolt.","One bad bolt. The inspector showed us.","I was waiting to tell him till he could hear it."]},ride(i,t){let e=lr(i,"russell");e!==0&&i.lift.docked===e&&i.door>.8&&!t.found&&Zc(i,t,e)},off(i,t,e){if(lr(i,"russell")===e&&!t.found)return Zc(i,t,e),!0},out:"He\u2019s not up here?",home:["He\u2019s learning to sit down.","Did you hear the one about the aneurysm?"]},lenny:{id:"lenny",name:"LENNY",age:50,how:"Shoplifting. Do not check his pockets.",look:"m s2 coat:#4a4a5a cap:#3a3a42 goatee moon",dir:1,w:30,good:-.2,story:1,in:"Evenin\u2019.",talk:["What moon?","There ain\u2019t no moon. I seent it. I seent there not bein\u2019 one."],ride(i,t){i.lift.docked===i.s.lo&&!t.fess&&t.rideT>1&&(t.fess=1,t.out=!0,i.line(t,"FINE.",1.2))},off(i,t,e){i.line(t,"I was GONNA put it back.",2.6),i.s.flags.moon=1,t.w=t.w0=.1,i.s.items.some(n=>n.id==="moon")||(i.gain("moon"),i.emit("gift",{ids:["moon"]})),i.emit("moon",{p:t})},home:["I ain\u2019t say nothin\u2019.","They got it in a closet. Between five and six. You ain\u2019t hear it from me.","You ain\u2019t seen me. I ain\u2019t seent you."]},up:{id:"up",name:"UPSTAIRS",age:"\u221E",how:"She isn\u2019t mad.",look:"f s4 cardigan:#f2ead8 pants:#e8dcc0 inner:#ffffff bun:#e8e4da glasses mug pearls tall",dir:1,w:0,good:1,story:1,stay:1},down:{id:"down",name:"DOWNSTAIRS",age:"\u221E",how:"He\u2019s doing great, actually.",look:"m s3 hawaii:#a8241c horns goatee shades chain comb:#2a1c14 beer",dir:-1,w:0,good:1,story:1,stay:1},roz:{id:"roz",name:"ROZ",age:81,how:"In her own bed. The window was open.",look:"f s2 pajama:#e8b04a perm:#f2efe8 glasses:#c8402a wrinkles oneshoe:#c8402a lips short",dir:1,fl:6,w:.02,good:2,story:1,stay:1,home:["Hold the door!","It\u2019s egg salad.","Nice hat, Todd!","I\u2019ve got the other shoe on now."]},guy:{id:"guy",name:"THE GUY ON THE STAIRS",age:79,how:"He\u2019s waiting for somebody.",look:"m s2 cardigan:#6a7a5a pants:#5a5a4a side:#e8e4da glasses sandwich",dir:1,w:0,good:2,story:1},socrates:{id:"socrates",name:"SOCRATES",age:70,how:"Hemlock. Asked for another.",look:"m s2 toga bigbeard:#f2efe8 bald wrinkles",dir:0,w:0,good:1,home:["Are you being served? By whom?","If you don\u2019t know what you want, how will you know when you\u2019ve got it?","Is it a good pour, or do you like it because I poured it?"]},virgil:{id:"virgil",name:"VIRGIL",age:50,how:"Fever. Unfinished business. Specifically, a poem.",look:"m s3 toga curly:#4a2f1c flower drink",dir:0,w:0,good:1,home:["He fainted twice. On the TOUR.","He put his ex in the good part.","Everybody he didn\u2019t like, he\u2019d go, \u201COoh, he\u2019s in here too.\u201D"]},baby:{id:"baby",name:"BABY",age:0,how:"Technicality.",look:"baby s2 toga martini",dir:0,w:0,good:1,home:["(He\u2019s had enough.)","(He\u2019s cutting himself off.)","(He asks if you\u2019ve got a light.)"]},darryl:{id:"darryl",name:"DARRYL",age:44,how:"Not dead. He just works here.",look:"m s2 overalls:#4a5a6a tee:#c8c0b0 cap:#4a5a6a stache wrench",dir:0,w:0,good:1,home:["They said, \u201CPut it somewhere.\u201D This is somewhere.","It\u2019s not even cheese. I checked.","I seent it. I seen it. You ain\u2019t."]},hat:{id:"hat",name:"HAT",age:"",how:"Got out.",look:"o s2 uniform short:#3a2a20",dir:1,w:.02,good:2,home:["(They wave.)","(They\u2019re looking at the view.)","(They\u2019ve got half a sandwich.)"]},kit:{id:"kit",name:"KIT",age:88,how:"She did everything right.",look:"f s4 scrubs:#3a5a8a perm:#e8e4da glasses wrinkles short",dir:1,w:2.4,kind:"sorry",good:2,story:1,in:"I\u2019m looking for a\u2026 you won\u2019t know him.",on(i,t){t.fixed=!0,t.cue=0},ride(i,t){let e=[[2.4,0,"Hey, Kit."],[4.6,1,"\u2026"],[6.4,1,"I tried. I want you to know that I\u2026"],[9.4,0,"You did everything right."],[12,1,"Did you say something about a RING?"],[14.6,0,"It passed."]];for(;t.cue<e.length&&t.rideT>e[t.cue][0];){let n=e[t.cue++];n[1]?i.line(t,n[2]):i.emit("operator",{text:n[2]}),t.cue===4&&(t.w=t.w0=.02,i.emit("lighter",{p:t,from:2.4,to:.02}))}t.cue>=e.length&&t.rideT>17&&!t.finished&&(t.finished=1,t.fixed=!1,i.left=Math.max(0,i.left-1),t.counted=!0,i.s.flags.kit=1,xs(i,t,"kit"))},talk:["He owes me a dinner."]}};for(let i in Ce)/^todd[1-6]$/.test(i)&&(Ce[i].now=!1);{let i="Barb Len Trudy Hank Mona Cliff Peg Artie Lois Vern Dottie Sid Rhonda Murray Jan Ozzie Fran Bert Gladys Norm Pat Irv Shirl Gil Maxine Herb Nadine Lou Wilma Stu Bettina Morty Carol Chuck Yolanda Ralph Inez Gus Darla Wayne".split(" "),t=["Shrimp.","Shrimp.","Also shrimp.","Seconds.","Thirds.","The slide.","Limbo.","The other shrimp.","Conga line. Was last.","Conga line. Was first.","Thought it was the drill.","The drill.","Upgraded to a balcony.","All-inclusive.","Casino. Was up, too.","Chocolate fountain.","Went back for the ice sculpture.","Norovirus. Then the iceberg.","Was told there\u2019d be a lifeboat. It was a timeshare presentation.","Asked the captain if he was sure.","Karaoke. \u201CMy Heart Will Go On.\u201D","It did not go on.","Shuffleboard.","Shrimp, again.","Aqua aerobics.","Won the raffle.","Couldn\u2019t find his sea legs. Found the sea.","Saved the cello.","Finally relaxed.","Fourths.","Bingo.","The magician.","Towel swan.","Bottomless mimosa.","Hypnotist. She\u2019s still asleep.","Told it was an \u201Copen bar.\u201D It was a sandbar.","Napkin folding.","Shrimp.","You guessed it.","Two-for-one."],e=["#e0705a","#3a9ab0","#e8b03a","#5aa06a","#d86aa0","#6a7ac8"],n=["sunhat","lei","shades","floatie","camera","drink","martini","visor","glasses lei","headband","fork","mic"];for(let s=0;s<40;s++){let a=s%2===0,r=["#d8d4cc","#8d8a86","#b5803c","#4a2f1c","#a2401e"][s*7%5],o=`${a?"f":"m"} s${1+s*3%7} ${s%5===1?"round ":""}${s%4===3?"swim":s%7===5?"towel":"hawaii"}:${e[s%6]} ${(a?["perm","bob","bun","curly"]:["side","comb","bald","parted"])[s*5%4]}:${r} ${n[s*5%12]}`;Ce["c"+s]={id:"c"+s,name:i[s].toUpperCase(),age:54+s*13%33,how:t[s],look:o,dir:s%5===2?-1:1,w:s%5===2?.4:.05,good:.4,cruise:1}}Ce.captain={id:"captain",name:"CAPTAIN LARS",age:58,how:"Went down with the ship. Eventually.",look:"m s1 uniform:#f2efe6 captain bigbeard:#d8d4cc pipe",dir:-1,w:2.2,good:-1,story:1,in:"I was directing from the lifeboat.",talk:["It was quite a small iceberg.","I had seen bigger.","I was telling them about the bigger one."]}}function lr(i,t){let e=i.s.residents.find(n=>n.d===t);return e?e.f:0}function Zc(i,t,e){t.found=1;let n=i.people.find(s=>s.d==="russell");n||(n=i.make(Ce.russell,{res:i.s.residents.findIndex(s=>s.d==="russell"),w:2.5}),Object.assign(n,{st:"home",f:e,x:5.2,z:-1,tx:5.2,tz:-1}),i.people.push(n)),Object.assign(t,{st:"exit",f:e,x:3,z:-.8,tx:n.x>4.3?n.x-.8:n.x+.8,tz:n.z+.05,slot:-1,t:0,out:!1}),n.tx=n.x,n.tz=n.z,i.line(t,"DAD?",1.6),i.s.flags.dani=1,i.emit("found",{p:t,r:n}),jc(i,t,n,e)}function jc(i,t,e,n){let s=()=>{let a=i.s.residents.find(r=>r.d==="russell");a&&(a.w=.04,a.k=""),e&&(i.emit("lighter",{p:e,from:e.w,to:.04}),e.w=e.w0=.04,e.kind="",e.heard=!0)};i.scene={t:0,i:0,p:t,r:e,f:n,lines:[[1.8,"r",n<0?"You shouldn\u2019t be down here.":"Dani? \u2026No. You\u2019re thirty-six."],[4.6,"p","It was a bolt, Dad."],[6.8,"r","What?"],[8.4,"p","It was one bad bolt."],[10.8,"r","\u2026"],[12.8,"r","It was a bolt?"]],done(){if(s(),i.you(-.06),n<0){for(let a of[e,t])a&&Object.assign(a,{st:"wait",tk:2,back:!0,visit:!1,heard:!0,qi:a===t?-1:-2,counted:a!==t});i.queueUp(n)}else t.counted||(i.left=Math.max(0,i.left-1),t.counted=!0,i.move_in(t,n),t.st="home")}}}function xs(i,t,e){Object.assign(t,{stay:!0,fixed:!0,noslot:!0,d:e,story:e,slot:-1,st:"ride",out:!1}),t.slot=-1,t.heard=!1,t.line=0,t.tl=null}var Jc=(i,t)=>i.s.flags[t]||0,Ol=[{id:"d1",w:1,n:2,at:5,who:"down",lines:["Hey! Is this thing on? It\u2019s Downstairs.","Listen. Some of those UP tickets are garbage.","You get one that\u2019s heavy, you put \u2019em off with me. Tap \u2019em on the shoulder. I pay cash.","You\u2019ll know. It\u2019s like lifting a piano."],done(i){i.s.flags.deal=1}},{id:"u1",w:1,n:4,at:4,who:"up",lines:i=>Jc(i,"bounty")?["Hi, sweetie. It\u2019s Upstairs.","I\u2019m not mad.","I just think it\u2019s interesting that some of my people never got here."]:["Hi, sweetie. It\u2019s Upstairs.","Just checking in. You\u2019re doing great.","Did you eat?"]},{id:"d2",w:2,n:1,at:5,who:"down",lines:i=>Jc(i,"bounty")?["Me again. Hey. Hi.","What are you SENDING me?","They keep apologizing. One of them apologized to a chair.","Somebody did the dishes. ALL the dishes.","It smells like banana bread down here, man."]:["Me again. Hey. Hi.","You\u2019re not sending me the heavy ones.","It\u2019s fine. It\u2019s quiet. It\u2019s just me and Kyle.","Do you know how many songs Kyle has?"]},{id:"u2",w:2,n:3,at:4,who:"up",lines:["Hi, hon. It\u2019s Upstairs.","Somebody up here has started an HOA.","Somebody else is selling oils.","They\u2019re all so charming. I can\u2019t find my purse."]},{id:"d3",w:2,n:5,at:4,who:"down",lines:["So I looked into it. The heavy thing.","It\u2019s not what they DID.","It\u2019s how bad they feel about it.","Did you know that? I did not know that.","\u2026So who the hell have I got down here?"],done(i){i.s.flags.know=1,i.s.flags.nobounty=1,i.emit("know")}},{id:"u3",w:3,n:0,at:4,who:"up",lines:["It\u2019s me.","You could go and get them, you know.","Stop on one of his floors and tap somebody on the shoulder.","They\u2019ll say they\u2019re fine where they are. Take them anyway."],done(i){i.s.flags.fetch=1}},{id:"d4",w:3,n:3,at:4,who:"down",lines:["I had a guy down here crying because he forgot to water somebody\u2019s plants.","In 2003.","I gave him a plant. I didn\u2019t know what to do. I gave him a plant."]},{id:"u4",w:3,n:5,at:4,who:"up",lines:["Is he eating? You can tell me.","Not that I care.","He used to just stand there with the refrigerator open."]},{id:"d5",w:4,n:0,at:4,who:"down",lines:["She came by. To see the kids\u2019 drawing.","She stayed for a beer.","It\u2019s warm. Everything\u2019s warm. She said it was fine."]},{id:"u5",w:4,n:4,at:4,who:"up",lines:["We\u2019ve been talking. He and I.","About you.","Sweetie, do you know you\u2019ve got a ticket?","It\u2019s been in your pocket the whole time."]},{id:"d6",w:4,n:5,at:4,who:"down",lines:["Hey, Hat. Look. You did good.","Nobody ever got off that thing before you and nobody\u2019s gonna make you.","There\u2019s just one more. She\u2019s running late."]},{id:"t1",w:5,n:0,at:4,who:"up",lines:["Hi, Todd, sweetie. First day!","The hat\u2019s supposed to look like that."]},{id:"t2",w:5,n:2,at:4,who:"down",lines:["TODD! My man. You ever play Madden?"]}],Nd=[{id:"todd1",w:1,n:1,at:5},{id:"todd2",w:1,n:3,at:6},{id:"soup",w:1,n:4,at:4},{id:"russell",w:1,n:5,at:5},{id:"todd3",w:2,n:0,at:6},{id:"dani",w:2,n:4,at:5},{id:"todd4",w:2,n:3,at:7},{id:"todd5",w:3,n:0,at:6},{id:"lenny",w:3,n:1,at:6},{id:"todd6",w:3,n:4,at:6},{id:"todd7",w:4,n:1,at:4},{id:"wendell",w:4,n:3,at:5},{id:"kit",w:5,n:2,at:5}];function Ud(i){let t=i.week*7+i.night,e=[];for(let n of Nd)!i.beats[n.id]&&n.w*7+n.n<=t&&!(n.id==="wendell"&&i.flags.soup!==1)&&e.push(n);return e.slice(0,2)}var Od=(i,t,e)=>i+(t-i)*e,Fd=[4.8,4.2,3.7,3.4,3.1,2.9],Bd=[3.1,2.9,2.85,2.7,2.65,2.5],zd=.965;function Hd(i,t,e){let n=[],s=a=>i.seen["party"+a]||0;for(let a=0;a<e;a++){let r=qn.map((h,c)=>c).filter(h=>!n.some(c=>c.k===h)),o=Math.min(...r.map(s)),l=r.filter(h=>s(h)===o);n.push({k:l[Math.floor((t?t.rnd():.5)*l.length)],at:e===1?.5:.24+.58*a/(e-1)})}return n}function Fl(i,t,e){let n=i.week,s=i.night,a=Math.min(n,9),r=n===1?[1,2,2,3,3,3,3][s]:Math.min(6,n+2),o=n===1?[1,1,2,2,3,3,3][s]:Math.min(6,n+2),l=[];if(r>i.hi){for(let p=i.hi+1;p<=r;p++)l.push(p);i.hi=r}if(-o<i.lo){for(let p=i.lo-1;p>=-o;p--)l.push(p);i.lo=-o}let h,c=[],f=[],d=s%7;if(d===6)h=Gd(i,t);else{let p=n===1?[7,10,11,12,13,14][s]:Math.round([13,14,15,16,17,18][s]*(1+.05*(a-2))),u=n===1?Fd[s]:Bd[s]*Math.pow(zd,a-2),y=n===1?[{plain:1},{plain:1},{liar:.16,tag:.06,plain:.78},{liar:.14,oops:.12,tag:.08,plain:.66},{liar:.13,oops:.12,sorry:.08,fair:.05,tag:.1,plain:.52},{liar:.13,oops:.12,sorry:.1,charm:.06,fair:.06,tag:.1,plain:.43}][s]:{liar:.1,oops:.1,sorry:.13,charm:.06,slick:.07,fair:.09,tag:.13,plain:.32};h={n:p,gap:[u,u*.74],mix:y,cap:6,start:s===0&&n===1?1:2,gentle:n===1&&s===0,run:n===1&&s===0?0:.75,visit:n===1&&s<3?0:.12};let m=n===1?[0,0,1,1,1,2][s]:Math.min(4,[1,1,2,1,2,2][s]+(n>2?1:0)*(s%2)+(n>5?1:0));m&&(h.rush=Hd(i,t,m),h.guests=h.rush.reduce((g,M)=>g+qn[M.k].ids.length,0),h.n+=h.guests),n>=2&&(h.climb=[n===2&&s===0?16:9,Od(17,8,Math.min(1,(n-2)/5+s*.05))]),n>=3&&(h.fall=[14,18]),n===1&&s===2&&(c.push({id:"marjorie-never-hurt-a-fly",at:5}),h.n++),n===1&&s===3&&(c.push({id:"tiny-swerved-for-a-turtle",at:5}),h.n++);for(let g of Ud(i))c.push({id:g.id,at:g.at}),h.n++,e||(i.beats[g.id]=1)}for(let p of Ol)if(p.w*7+p.n<=n*7+s&&!i.flags["call_"+p.id]&&!(p.w===5&&!i.done)&&!(p.w<5&&i.done)){let u=typeof p.lines=="function"?p.lines(t):p.lines;if(f.push({...p,lines:u,done(y){i.flags["call_"+p.id]=1,p.done?.(y)}}),f.length>=1)break}return i.done&&n===5&&s===0&&(h.title="Monday",h.sub="It\u2019s Todd now."),t&&!e&&Bl(i,t),h.kind=h.kind||"night",h.cast=[...h.cast||[],...c],h.calls=[...h.calls||[],...f],h.opened=l,h.week=n,h.day=d,h}function Bl(i,t){let e=n=>{if(!t.people.some(s=>s.d===n&&s.stay)){let s=t.make(Ce[n]);xs(t,s,n),s.x=.7,s.z=-.5,t.people.push(s)}};i.flags.soup===1&&e("soup"),i.flags.todd&&!i.done&&e("todd"),i.flags.kit&&e("kit")}function Gd(i,t){let e=i.week,n=e===1?"cruise":e===2?"exes":e===3?"climb":e===4&&!i.done?"door":["cruise","climb","exes"][e%3];return{cruise:Vd,exes:Wd,climb:Xd,door:Yd}[n](i,t)}function Vd(i){let t=Array.from({length:40},(n,s)=>"c"+s),e=Math.min(40,34+(i.week-1)*2);return{kind:"cruise",title:"Sunday",sub:"The MS Good Times. All of it.",n:e,gap:[1.7,i.week>1?.95:1.08],mix:{plain:1},pool:t,cap:8,start:5,run:.3,cast:[{id:"captain",at:e-1}],first:.4}}var hr=[["d","You look good."],["u","Don\u2019t."],["d","I\u2019m just saying. The cardigan."],["u","We are here to talk about the schedule, Lou."],["d","I\u2019m getting all the SAD ones!"],["u","And I\u2019m getting con men. One of them sold my CLOUD."],["d","You always said you wanted somebody charming."],["u","I HAD somebody charming."],["d","\u2026"],["u","Eyes on the road, please."],["d","Remember when it was just us and the dark?"],["u","You hated the dark."],["d","I hated that you kept turning the light on."],["u","I wanted ONE LAMP, Lou."],["d","They think it was about them. You know that?"],["u","What was?"],["d","The split. They think it\u2019s their fault. Every one of them. Why do you think they\u2019re so heavy?"],["u","\u2026"],["u","It was never about them."],["d","I know that. YOU know that."],["u","Did anybody ever TELL them?"],["d","I thought you told them."],["u","I thought YOU told them."],["d","\u2026"],["d","Well, shit."],["u","Language."]];function Wd(i,t){return{kind:"exes",title:"Sunday",sub:"They both need a ride.",n:22,gap:[3,2.4],mix:{liar:.08,oops:.1,sorry:.16,fair:.1,slick:.06,tag:.08,plain:.42},cap:6,start:1,run:.5,visit:.1,pull:0,script(e,n){let s=this;if(!s.u){s.u=e.make(Ce.up),s.d=e.make(Ce.down);for(let[a,r]of[[s.u,1],[s.d,2.45]])xs(e,a,a===s.u?"up":"down"),a.x=r,a.ax=r,a.z=-1.25,e.people.push(a);s.i=0,s.ft=2.2,s.want=0,e.emit("exes")}if(s.u.ax=1,s.d.ax=2.45,s.ft-=n*(e.hush>.5?1.4:1),s.pull+=(s.want-s.pull)*Math.min(1,n*2.2),s.ft<=0&&s.i<hr.length){let[a,r]=hr[s.i++],o=a==="u"?s.u:s.d;e.line(o,r,1.4+r.length*.05),s.ft=2+r.length*.05+(r==="\u2026"?1:0),s.want=r==="\u2026"||s.i>23?0:a==="u"?-1.25:1.35,e.emit("fight",{who:a,i:s.i}),s.i===19&&(e.s.flags.never=1)}s.i>=hr.length&&(s.want=0),s.hold=s.i<hr.length},won(e){for(let n of[this.u,this.d])n&&(n.stay=!1,n.fixed=!1,n.st="exit",n.f=e.lift.docked??0,n.leave=!0,n.tx=7.4,n.tz=-.7,n.t=0);e.s.flags.know=1,e.s.flags.nobounty=1}}}function Xd(i){let t=i.residents.filter(n=>n.f<0).length,e=Math.max(12,Math.min(34,t));return{kind:"climb",title:"Sunday",sub:t>16?"Everyone you sent down.":t?"They want to talk to somebody.":"Everyone you sent down. (Nobody.)",n:0,gap:[9,9],mix:{plain:1},cap:7,start:0,climbV:1.35,hold:!0,total:e,script(n,s){let a=this;if(a.c=a.c??0,a.ct=(a.ct??1.5)-s,a.ct<=0&&a.c<a.total){let r=n.climber(n.s.lo-.5-n.rnd()*.5);a.c++,r||(a.c=a.total),a.ct=Math.max(.9,3.4-a.c*.085)}for(let r of n.people)r.flat&&r.st==="home"&&r.t>5&&r.hits<3&&(r.flat=0,Object.assign(r,{st:"climb",y:n.s.lo-.2,x:2.1-n.rnd()*1.3,z:-1.5,back:!0,near:0,tk:null,counted:!0}),n.emit("climb",{p:r}));a.hold=a.c<a.total,n.left=Math.max(0,a.total-a.c)+n.people.filter(r=>r.st==="climb"||r.st==="drop"||r.back&&(r.st==="ride"||r.st==="wait"||r.st==="come")).length}}}var cr=[["You held it.",2.6,null],["You didn\u2019t last time.",3,1.5],["I had one shoe on. I had half a bagel in my mouth.",3.6,1.45],["And you looked right at me.",2.8,1.45],["And you did the face.",2.6,1.35],["\u201COh, no, I\u2019m trying to hold it!\u201D",2.8,1.3],["You were not trying to hold it.",2.8,1.2],["Nineteen seventy-four. You had that same stupid hat.",3.6,1.1],["So I took the stairs.",3.2,.95],["There was a guy on the stairs.",4,.7],["Eating a sandwich. On the STAIRS. Who does that?",3.6,.55],["Fifty-one years.",3.4,.4],["Three kids. One of them\u2019s a dentist. We don\u2019t bring it up.",3.8,.3],["I told that story at every party. The elevator. The hat.",3.6,.2],["I always wanted to find you and say thank you.",3.4,.12],["And also, fuck you.",3.2,.06],["You\u2019ve been carrying that around? THAT?",3.4,.02],["Oh, honey.",2.6,0],["You can let go now.",99,0]],qd=["Can we go?","Just go.","She\u2019ll get the next one.","What are we waiting for?","Is it stuck?","Come ON.","She\u2019s not going to make it.","I have a TICKET.","Close the door.","It\u2019s always somebody."];function Yd(){return{kind:"door",title:"Sunday",sub:"",n:9,gap:[3.4,3],mix:{sorry:.2,plain:.7,fair:.1},cap:99,start:2,run:0,hold:!0,nofail:!0,ending:!0,script(i,t){let e=this;if(e.stage=e.stage??0,e.st=(e.st??0)+t,e.stage===0)i.toCome>0||i.people.some(s=>!s.stay&&["come","wait","run","board","ride","drop"].includes(s.st))||(e.stage=1,e.st=0,i.emit("quiet"));else if(e.stage===1){if(e.st>2.2){e.stage=2,e.st=0,e.surge=0,e.far=1,e.hold_=0;let n=Array.from({length:40},(s,a)=>a).sort(()=>i.rnd()-.5).slice(0,13);e.names=n}}else if(e.stage===2){if(e.surge<13&&e.st>.16){e.st=0;let n=Zd(i,e.surge++),s=i.make(n);Object.assign(s,{tk:1+Math.floor(i.rnd()*6),st:"come",f:0,x:5.55,z:-2-i.rnd()*2,crowdie:1}),i.people.push(s);let a=e.surge-1,r=[[3.42,-.45],[3.8,-.95],[4.15,-.5],[4.45,-1.05],[3.5,-1.5],[4.05,-1.55],[6.6,-.5],[6.85,-1],[6.4,-1.05],[6.72,-1.5],[4.6,-.45],[3.62,-.75],[6.5,-.75]];[s.tx,s.tz]=r[a%13],s.qi=a}e.surge>=13&&e.st>2.6&&i.lift.docked===0&&(e.stage=3,e.st=0,e.shout=0,e.roz=i.make(Ce.roz),Object.assign(e.roz,{st:"far",f:0,x:5.55,z:-64,run:1}),i.people.push(e.roz),i.emit("roz",{p:e.roz}))}else if(e.stage===3){let n=i.lift.docked===0,s=e.roz;if(n?(e.hold_+=t,s.z=Math.min(-2.2,s.z+t*(e.hold_<26?1.5:1.85)),s.v=1):(e.hold_=Math.max(0,e.hold_-t*.3),s.v=0,s.z=Math.max(-64,s.z-t*.1)),e.shout-=t,e.shout<=0&&s.z<-8&&(i.line(s,["HOLD THE DOOR!","Hold it! Hold it!","I\u2019m coming! I\u2019m\u2026 I\u2019m eighty-one!","Hold the door!","Don\u2019t you do the face!"][e.k=((e.k??-1)+1)%5],2.4),e.shout=6.2),i.crowd=i.waiting(0).length,i.crowdCap=6,i.crowdLim=20,i.crowdT=e.gone?0:n?Math.min(20,e.hold_*.95):i.crowdT,!e.gone&&n&&(e.push=(e.push??3)-t,e.push<=0)){e.push=1.7;let a=i.people.filter(r=>r.crowdie&&(r.st==="ride"||r.st==="wait")&&!r.say);a.length&&i.line(i.pick(a),i.pick(qd),1.8)}if(!e.gone&&e.hold_>21){e.gone=1,i.crowdT=0,i.people.some(a=>a.crowdie&&["ride","wait","come","board"].includes(a.st))&&i.emit("stairs",{n:13,last:!0});for(let a of i.people)if(a.crowdie&&["ride","wait","come","board"].includes(a.st)){let r=a.st==="ride"||a.st==="board"?3:a.x;Object.assign(a,{st:"exit",f:0,x:r,leave:!0,tx:7.5,tz:-.6-i.rnd()*.5,t:0,slot:-1,stay:!1,fixed:!1})}}for(let a of i.people)a.crowdie&&a.st==="exit"&&a.f!==0&&(a.crowdie=0);s.z>=-2.25&&(e.stage=4,e.st=0,Object.assign(s,{st:"come",tx:3.35,tz:-.7,v:1}))}else if(e.stage===4){let n=e.roz;n.st==="wait"&&i.lift.docked===0&&(n.st="ride",xs(i,n,"roz"),n.ax=2,n.x=3,e.stage=5,e.st=0,e.i=-1,e.lt=1.6,i.emit("rozin",{p:n}),i.fin={stage:5})}else if(e.stage===5){let n=e.roz;n.ax=2;let s=i.lift.docked===null&&i.lift.hand;if(e.idle=s||e.i<1?0:(e.idle||0)+t,(s||e.i<1||e.lt>.25)&&(e.lt-=t),e.lt<=0&&e.i<cr.length-1){let[a,r,o]=cr[++e.i];i.line(n,a,r===99?99:r-.3),e.lt=r,o!==null&&(e.you=o),i.emit("rozline",{i:e.i,t:a,n:cr.length}),e.i===cr.length-1&&(e.stage=6,e.st=0,i.emit("letgo?"))}e.you!==void 0&&(i.s.you+=(e.you-i.s.you)*Math.min(1,t*1.6))}else if(e.stage===6)i.s.you+=(0-i.s.you)*Math.min(1,t*2),!i.lift.hand&&e.st>.5&&(e.stage=7,e.st=0,e.y0=i.lift.y,i.fin={stage:7,lock:!0},i.lift.docked=null,i.lift.aim=null,e.roz.say=null,e.roz.sayT=0,i.emit("letgo!"));else if(e.stage===7){let n=i.s.hi,s=n-i.lift.y;i.lift.docked=null,i.lift.aim=null,i.lift.hand=null,e.vy=Math.min(.62,(e.vy??0)+t*.1);let a=Math.min(e.vy,Math.max(.05,s*.9));i.lift.v=a,i.lift.y=Math.min(n,i.lift.y+a*t)-a/120,s<.02&&(i.lift={...i.lift,y:n,v:0,docked:n},e.stage=8,e.st=0,i.emit("top"))}else if(e.stage===8){i.lift.hand=null,i.lift.docked=i.s.hi,i.lift.y=i.s.hi,i.lift.v=0;let n=e.roz,s=e.after=e.after??0;s===0&&e.st>1.2&&(e.after=1,i.emit("guy",{text:"You\u2019re late."})),s===1&&e.st>3.6&&(e.after=2,i.line(n,"Somebody held the door.",3)),s===2&&e.st>6.2&&(e.after=3,Object.assign(n,{st:"exit",stay:!1,fixed:!1,f:i.s.hi,x:2.7,tx:6.72,tz:-.62,t:0,slot:-1}),i.emit("rozoff")),s===3&&e.st>10.4&&(e.after=4,i.line(n,"Well? You getting out or what?",99),i.fin={stage:9,lock:!0,side:0},i.emit("side?"),e.stage=9,e.st=0)}else if(e.stage===9){if(i.lift.hand=null,i.lift.docked=i.s.hi,i.lift.y=i.s.hi,i.lift.v=0,i.fin.side>=1&&!e.outT&&(e.outT=1,e.st=0,e.roz.say=null,i.emit("stepout")),e.outT&&e.st>2.4&&!e.t1){e.t1=1;let n=i.people.find(s=>s.d==="todd");n&&i.line(n,"I got it, Hat.",2.4)}if(e.outT&&e.st>5.4&&!e.t2){e.t2=1;let n=i.people.find(s=>s.d==="todd");n&&i.line(n,"Does the hat come with it?",2.6),i.emit("hat")}e.outT&&e.st>8.6&&!e.t3&&(e.t3=1,i.fin={stage:10,lock:!0,drive:!0},e.stage=10,e.st=0,i.emit("theend"))}else e.stage===10&&$d(i,e,t)}}}function $d(i,t,e){let n=i.lift;n.hand=n.aim=n.docked=null;let s=o=>{let l=i.people.filter(c=>c.f===o&&!c.stay&&(c.st==="home"||c.st==="exit")).sort((c,f)=>c.x-f.x||c.uid-f.uid),h=l.length;l.forEach((c,f)=>{c.slotted=f,c.tx=o===i.s.hi?c.tx:h<2?5:3.45+f*3.25/(h-1),c.tz=f%2?-1.15:-.55})};if(t.to===void 0){t.to=i.s.hi-4,t.park=0,t.v=0;for(let o=i.s.lo;o<=i.s.hi;o++)s(o)}if(t.park>0){if(t.park-=e,n.v=0,n.y=t.to,t.park<1.5&&!t.swap){t.swap=1;let o=i.people.filter(h=>h.tour&&h.st==="ride");for(let h of o)i.rnd()<.7&&Object.assign(h,{st:"exit",f:t.to,x:3,z:-.8,tx:3.7+i.rnd()*2.8,tz:-.5-i.rnd()*1.2,t:0,slot:-1,tour:!1});let l=i.people.filter(h=>h.st==="home"&&h.f===t.to&&!h.stay&&h.t>6);for(let h=0;h<3&&l.length;h++){if(i.riders().map(d=>d.slot).includes(h))continue;let f=l.splice(Math.floor(i.rnd()*l.length),1)[0];Object.assign(f,{st:"board",slot:h,t:0,rideT:0,tour:!0,tk:null})}s(t.to)}if(t.park<=0){t.swap=0;let o=t.to;do t.to=i.s.lo+Math.floor(i.rnd()*(i.s.hi-i.s.lo));while(Math.abs(t.to-o)<2||t.to===0)}return}let a=t.to-n.y,r=Math.sign(a)*Math.min(2.4,Math.sqrt(Math.abs(a)*3));t.v+=Math.max(-e*3,Math.min(e*3,r-t.v)),n.v=t.v,n.y+=t.v*e,Math.abs(a)<.03&&(n.y=t.to,t.v=0,t.park=2.6)}function Zd(i,t){let e=Ce["c"+t*7%40];return{...e,id:e.id,in:void 0,how:e.how,dir:1,w:.05}}function Qc(i){let t=i.s;if(!t.done){t.done=!0,t.you=.1,t.week=5,t.night=0,t.items=[],t.n.weeks++,t.fails=0;for(let e of["hat","roz"])t.residents.push({d:e,f:6,w:.02,g:2,k:"",u:1})}}var ur=3.05,Jd=new Map(Xn.map(i=>[i.id,i])),Sn=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];var t0={limbo:{who:[["socrates",5,-1.75],["virgil",3.7,-.9],["baby",6.35,-.7]],hello:[["socrates","And what do YOU think you\u2019ll have?"],["socrates","It\u2019s on the house. What is a \u201Chouse\u201D?","umbrella"],["virgil","I used to do tours of downstairs."],["virgil","One customer. Wrote the whole thing down."]],again:[["socrates","Back so soon? What is \u201Csoon\u201D?"],["baby","(He\u2019s had enough.)"]]},closet:{who:[["darryl",3.75,-.75]],hello:[["darryl","Whoa whoa whoa. You didn\u2019t see this."],["darryl","Fine. One week. Bring it BACK.","moon"],["darryl","It\u2019s heavier than it looks on TV."]],again:[["darryl","I said one week."]]}},Kd={soup:[.98,-.34],todd:[.92,-1.12],kit:[1.35,-1.2],up:[1.02,-1.25],down:[2.45,-1.25],roz:[2,-.6]};function zl(){return{v:1,you:.35,week:1,night:0,clock:0,hi:1,lo:-1,seen:{},residents:[],beats:{},flags:{},n:{up:0,down:0,missed:0,held:0,heard:0,thump:0,saved:0,stairs:0,nights:0,weeks:0,perfect:0,coins:0,caught:0},items:[],coins:0,found:{},runSeed:1,best:0,done:!1,set:{}}}function jd(i){let t=i>>>0,e=()=>{t=t+1831565813|0;let n=Math.imul(t^t>>>15,1|t);return n=n+Math.imul(n^n>>>7,61|n)^n,((n^n>>>14)>>>0)/4294967296};return e.get=()=>t,e.set=n=>{t=n},e}var ra=(i,t,e)=>i<t?t:i>e?e:i,dr=class{constructor(t,e={}){this.s=t||zl(),this.opt=e,this.rnd=jd(e.seed??(Date.now()^Math.random()*1e9)>>>0),this.ev=[],this.uid=1,this.lift=or(0),this.people=[],this.phase="title",this.t=0,this.chain=0,this.meter=0,this.express=0,this.crowdT=0,this.door=0,this.bt=0,this.hush=0,this.speaker=null,this.calls=[],this.call=null,this.S=xi(this.s.items,this),this.secret=null,this.night=null,this.offers=null,this.lastDock=0,this.fin=null,this.opened=!1,this.coinsTonight=0}emit(t,e){this.ev.push(e?{type:t,...e}:{type:t})}drain(){let t=this.ev;return this.ev=[],t}pick(t){return t[Math.floor(this.rnd()*t.length)%t.length]}get hi(){return this.s.hi}get lo(){return this.s.lo}begin(t){let e=this.s;this.night=t||Fl(e,this);let n=this.night;this.phase="night",this.t=0,this.left=n.n,this.toCome=n.n,this.next=n.first??.6,this.done=0,this.crowdT=0,this.coinsTonight=0,this.offers=null,this.express=0,this.chain=0,this.calls=[],this.call=null,this.callT=0,this.climbT=n.climb?n.climb[0]:1e9,this.fallT=n.fall?n.fall[0]:1e9,this.queue=(n.cast||[]).slice(),this.over=null,this.scene=null,this.mob=[],this.mobT=0,this.heardTonight=0,this.thumps=0,this.lostT=0,this.stairsing=!1,this.people=this.people.filter(s=>s.st==="ride"&&s.stay);for(let s of this.people)s.slot=-1;this.settle(),this.S=xi(e.items,this);for(let s of n.calls||[])this.calls.push({...s});this.ahead=null,this.queue.length&&this.emit("soon",{d:this.queue.map(s=>this.def(s.id))}),this.emit("night",{week:e.week,night:e.night,name:Sn[e.night%7],n:n.n,title:n.title,sub:n.sub});for(let s=0;s<(n.start||1);s++)this.arrive(!0);for(let s of e.items)Oe[s.id]?.night?.(this,s)}neighbors(){let t=this.s,e={},n=a=>Ce[a.d]&&!Ce[a.d].cruise?1:0,s=[];for(let a of t.residents.map((r,o)=>o).sort((r,o)=>n(t.residents[o])-n(t.residents[r])||o-r)){let r=t.residents[a];r.f>t.hi||r.f<t.lo||r.f===0||this.night?.kind==="door"&&r.f===t.hi||(e[r.f]=e[r.f]||0)>=5||!this.def(r.d)||(e[r.f]++,s.push([r,a,this.def(r.d)]))}return s}settle(){for(let[t,e,n]of this.neighbors()){let s=this.make(n,{res:e,w:t.w});Object.assign(s,{st:"home",f:t.f,x:3.5+this.rnd()*3.2,z:-.5-this.rnd()*1.25,face:this.rnd()<.5?-1:1,t:this.rnd()*10}),s.tx=s.x,s.tz=s.z,this.people.push(s)}}def(t){return typeof t=="object"?t:Jd.get(t)||wn[t]||Ce[t]}make(t,e={}){let n={uid:this.uid++,d:t.id,name:t.name2||t.name,age:t.age,how:t.how,look:t.look,dir:t.dir,kind:t.kind||"",tag:t.tag||"",good:t.good,w0:t.w,w:e.w??t.w,tk:null,st:"new",f:0,x:0,z:0,tx:0,tz:0,face:0,t:0,wait:0,line:0,heard:!1,slot:-1,mood:0,say:null,sayT:0};return Object.assign(n,e)}dest(t){let e=this.s;if(t.dir===0)return null;let n=t.dir>0?e.hi-(this.night?.kind==="door"?1:0):-e.lo;if(t.fl&&Math.abs(t.fl)<=n&&Math.sign(t.fl)===t.dir)return t.fl;let s=1+Math.floor(Math.pow(this.rnd(),1.15)*n);return t.dir*Math.min(n,s)}draw(){let t=this.night,e=this.s;if(t.pool){let h=t.pool[Math.floor(this.rnd()*t.pool.length)];return this.def(h)}let n=t.mix,s=this.rnd(),a=0,r="plain";for(let h in n)if(a+=n[h],s<a){r=h;break}let o=Xn.filter(h=>(r==="plain"?!h.kind&&!h.tag:r==="tag"?h.tag&&!h.kind:h.kind===r)&&!(h.once&&e.seen[h.id])&&!this.people.some(c=>c.d===h.id));if(r==="plain"){let h=this.upNext>0?1:-1,c=o.filter(f=>f.dir===h);c.length&&(o=c),this.upNext=this.rnd()<.5+.3*(this.upNext>0?-1:1)?1:-1}t.gentle&&(o=o.filter(h=>h.first).length?o.filter(h=>h.first):o),r==="tag"&&t.tags&&(o=o.filter(h=>t.tags.includes(h.tag))),o.length||(o=Xn.filter(h=>!h.kind&&!h.tag));let l=Math.min(...o.map(h=>e.seen[h.id]||0));return o=o.filter(h=>(e.seen[h.id]||0)===l),this.pick(o)}get held(){return this.mob.length+(this.night.rush||[]).reduce((t,e)=>t+qn[e.k].ids.length,0)}rush(t){let e=qn[t],n=this.s,s=o=>1+Math.floor(this.rnd()*o),a=s(n.hi),r=e.down&&e.down>=n.lo?e.down:-s(-n.lo);this.mob=e.ids.map(o=>{let l=wn[o];return{id:o,tk:l.fl&&l.fl>=n.lo&&l.fl<=n.hi?l.fl:l.dir>0?a:r}}),this.people=this.people.filter(o=>!(o.st==="home"&&e.ids.includes(o.d))),n.seen["party"+t]=(n.seen["party"+t]||0)+1,this.mobT=.6,this.next=Math.max(this.next,e.ids.length*.36+2.6),this.emit("soon",{d:e.ids.map(o=>wn[o])}),this.emit("rush",{name:e.name,how:e.how,n:e.ids.length})}arrive(t,e){let n=this.s,s=this.night;if(this.toCome<=0)return;this.toCome--;let a,r={},o=e?-1:this.queue.findIndex(d=>d.at===void 0?!1:s.n-this.toCome>=d.at);if(e)a=wn[e.id],r={tk:e.tk};else if(o>=0){let d=this.queue.splice(o,1)[0];a=this.def(d.id),r={story:d.id,...d.more||{}},d.fl!==void 0&&(r.tk=d.fl)}else{if(s.visit&&this.rnd()<s.visit){let d=this.people.filter(p=>p.st==="home"&&!p.stay&&!p.story);if(d.length){let p=this.pick(d),u=[];for(let y=n.lo;y<=n.hi;y++)y!==p.f&&y!==0&&Math.sign(y)===Math.sign(p.f)&&u.push(y);if(u.length){p.st="wait",p.tk=this.pick(u),p.visit=!0,p.wait=0,this.line(p,"Going "+(p.tk>p.f?"up":"down")+"?"),this.queueUp(p.f),this.emit("call",{f:p.f,p});return}}}a=this.ahead&&!this.people.some(d=>d.d===this.ahead.id)?this.ahead:this.draw(),this.ahead=null}let l=this.make(a,r);(l.tk===void 0||l.tk===null)&&(l.tk=this.dest(a)),l.f=0,l.new=!0,n.seen[a.id]=(n.seen[a.id]||0)+1,l.st="come",l.x=5.55,l.z=-4.5,l.t=0,t&&(l.z=-2),this.people.push(l);let h=this.lift,c=this.S.cap-this.load().n,f=this.people.filter(d=>d.f===0&&(d.st==="wait"||d.st==="come")&&d!==l).length;!t&&!e&&h.docked===0&&!s.gentle&&c>f&&!a.tag&&this.rnd()<(s.run??.75)&&(l.st="run",l.z=-11,l.held=!0,this.line(l,this.pick(we.hold),2.2),this.emit("hold",{p:l})),this.queueUp(0),this.emit("arrive",{p:l}),!this.ahead&&this.toCome>this.held&&(this.ahead=this.draw(),this.emit("soon",{d:[this.ahead]}))}queueUp(t){if(this.night?.kind==="door"&&this.night.stage>=2&&t===0)return[];let e=this.people.filter(n=>n.f===t&&(n.st==="come"||n.st==="wait")).sort((n,s)=>(n.qi??1e6)-(s.qi??1e6)||n.uid-s.uid);return e.forEach((n,s)=>{n.qi=s;let a=Math.max(0,s-7);n.tx=3.45+Math.min(s,7)*.45+a%7*.45+.1*(a>0),n.tz=a?-1.55:s%2?-1:-.5}),e}waiting(t){return this.people.filter(e=>e.f===t&&(e.st==="wait"||e.st==="come"))}riders(){return this.people.filter(t=>t.st==="ride"||t.st==="board")}load(){let t=0,e=0;for(let n of this.people)(n.st==="ride"||n.st==="board")&&(t+=n.w*this.wmul(n),e+=n.tag==="huge"?2:n.noslot?0:1);return{w:t,n:e}}wmul(t){return t.w>0?this.S.weight:1}get total(){return this.s.you*this.S.you+this.load().w+this.S.ballast+(this.night?.pull||0)}line(t,e,n){e&&(t.say=e,t.sayT=n||1.3+e.length*.045,this.emit("say",{p:t,text:e,t:t.sayT}))}down(){this.phase!=="over"&&(Wc(this.lift),this.emit("grab"),this.phase==="title"&&this.openUp())}move(t,e){if(this.secret){this.secret.pull+=Math.abs(t);return}this.fin?.lock||Xc(this.lift,t,e,this.S)}up(t){qc(this.lift,this.fin?.lock||this.secret?0:t,this.total,this.S),this.emit("letgo")}openUp(){this.opened||(this.opened=!0,this.emit("open"),this.begin())}tap(t){let e=this.people.find(n=>n.uid===t);return e?e.st==="ride"&&this.lift.docked!==null&&!e.stay&&!e.fixed?(e.out=!0,this.emit("tap",{p:e}),!0):e.st==="ride"&&this.S.trap&&this.lift.docked===null&&!e.stay&&!e.fixed?(Object.assign(e,{st:"drop",y:this.lift.y-.1,x:1.5,z:-.7,vy:Math.min(0,this.lift.v),t:0,spin:6,trap:!0,slot:-1}),this.emit("trap",{p:e}),this.live(),!0):e.st==="home"&&e.f<0&&e.good>0&&!e.story&&(this.s.flags.know||this.s.flags.fetch)&&this.phase==="night"&&this.lift.docked===e.f&&!this.fin&&this.night.kind!=="climb"?this.fetch(e):e.st==="home"||e.st==="wait"?(this.chat(e),!0):!1:!1}fetch(t){return this.load().n+1>this.S.cap?(this.line(t,"You\u2019re full. It\u2019s okay."),!0):(this.line(t,this.pick(we.stay)),Object.assign(t,{st:"wait",tk:99,back:!0,counted:!0,visit:!1,heard:!1,line:0,tl:null,qi:-1,wait:0,fetched:!0}),this.queueUp(t.f),this.s.flags.fetched=1,this.emit("fetch",{p:t}),!0)}chat(t){if(t.say)return;let e=this.def(t.d);if(t.st==="home"&&e?.home)return this.line(t,this.pick(e.home));if(this.fin?.drive)return this.line(t,this.pick(we.party));if(t.st==="home"&&t.f<0&&(t.kind==="sorry"||t.kind==="fair"))return this.line(t,this.pick(we.stay));this.line(t,t.st==="wait"?this.pick(we.crowd):this.pick(t.f>0?we.up:we.down))}update(t){t=Math.min(t,.05);let e=1/120;for(this.acc=(this.acc||0)+t;this.acc>=e;)this.acc-=e,this.tick(e)}tick(t){let e=this.lift,n=this.s;if(this.t+=t,this.phase==="title")return;this.phase==="night"&&this.night.script&&this.night.script(this,t);let s=this.S.calm&&this.hush>.5?this.S.calm:1;this.S.doorstop&&e.docked===0&&e.hand&&this.people.some(r=>r.st==="run")&&(e.hand.tgt=ra(e.hand.tgt,e.docked-.18,e.docked+.18)),this.secretly(t);let a=this.fin?.drive||this.secret?null:Yc(e,t,this.total,this.floorLo(),this.floorHi(),this.S);a&&this.lifted(a),this.door=ra(this.door+(e.docked!==null?t/(.16/this.S.doors):-t/.09),0,1),e.docked!==null&&this.door>.7?this.exchange(t):this.bt=.05,this.listen(t);for(let r of this.people)this.person(r,t*(r.st==="come"||r.st==="wait"?s:1));this.people=this.people.filter(r=>r.st!=="gone"),this.express>0?(this.express-=t,this.express<=0&&(this.S=xi(n.items,this),this.emit("expressend"))):this.meter=Math.max(0,this.meter-t*1.6),this.phase==="night"&&this.nightly(t*s);for(let r of n.items){let o=Oe[r.id];o?.tick&&o.tick(this,t,r)}this.scene&&this.acting(t),(this.phase==="night"||this.phase==="after")&&this.phone(t)}secretly(t){let e=this.lift,n=this.s,s=this.secret,a="at"+n.week;if(!s){if(this.phase!=="after"||e.docked!==null||!e.hand||e.held<1.6)return;let l=e.y>-.8&&e.y<-.2?"limbo":n.hi>=6&&e.y>5.2&&e.y<5.8&&n.flags.moon&&!n.done&&!n.items.some(h=>h.id==="moon")?"closet":null;if(!l)return;this.secret={id:l,base:l==="limbo"?-1:5,k:0,t:0,pull:0,y0:e.y,said:0,first:n.flags[l+"week"]!==n.week},e.v=0,t0[l].who.forEach(([h,c,f],d)=>{let p=this.make(Ce[h]);Object.assign(p,{st:"home",sec:!0,x:c,z:f,tx:c,tz:f,face:-.7,still:!0,f:0}),this.people.push(p)}),this.emit("secret",{id:l});return}if(e.v=0,e.y=s.y0,e.held=0,s.t+=t,s.out){s.k=Math.max(0,s.k-t*1.4),s.k===0&&(this.secret=null,this.people=this.people.filter(l=>!l.sec),e.hand&&(e.hand.tgt=e.y));return}if(s.k=Math.min(1,s.k+t*.62),s.k<1){s.t=0,s.pull=0;return}let r=t0[s.id][s.first?"hello":"again"],o=s.said;if(o<r.length&&s.t>.5+o*2.7){s.said++;let l=this.people.find(h=>h.sec&&h.d===r[o][0]);l&&this.line(l,r[o][1],2.5),r[o][2]&&s.first&&(n.flags[s.id+"week"]=n.week,n.flags[s.id]=1,this.gain(r[o][2]),this.emit("gift",{ids:[r[o][2]]}))}s.pull>.4&&s.t>.6&&(s.out=!0,this.emit("secretend",{id:s.id}))}acting(t){let e=this.scene;for(e.t+=t;e.i<e.lines.length&&e.t>e.lines[e.i][0];){let[,n,s]=e.lines[e.i++],a=n==="r"?e.r:e.p;a&&this.line(a,s,1.1+s.length*.05)}e.i>=e.lines.length&&e.t>e.lines[e.lines.length-1][0]+2.4&&(this.scene=null,e.done(e))}floorLo(){return this.s.lo}floorHi(){return this.s.hi}lifted(t){let e=this.s;if(t.type==="leave"){for(let n of this.people)n.st==="run"&&n.f===t.f&&(n.st="come",n.held=!1,n.sad=1.6,this.line(n,this.pick(we.missed),1.8),e.n.missed++,this.you(.03),this.emit("missed",{p:n}));for(let n of this.people)n.st==="board"&&n.t<.09&&(n.st="wait",n.slot=-1);this.emit("leave",{f:t.f})}else if(t.type==="dock"){let n=t.f,s=n!==this.lastDock,a=s&&(t.perfect||this.express>0);if(s&&!a&&this.pace&&(a=!0,this.pace.k=0,this.pace=null),this.lastPerfect=a||t.peak>8,s){a?(this.chain++,e.n.perfect++,this.addMeter(15+Math.min(10,this.chain)),this.coin(this.S.dingCoin)):this.chain>0&&(this.S.keep&&this.rnd()<this.S.keep||(this.chain=0));for(let r of e.items)Oe[r.id]?.dock?.(this,n,a,t,r)}if((t.buffer||0)>6){this.emit("crash",{hit:t.buffer});for(let r of this.riders())this.rnd()<.4&&this.line(r,this.pick(we.scared),1)}this.emit("dock",{f:n,perfect:a,chain:this.chain,peak:t.peak,free:t.free,moved:s,buffer:t.buffer||0}),this.lastDock=n,this.bt=.02,this.batch=0}else t.type==="buffer"&&this.emit("boing",{hit:t.hit})}addMeter(t){this.express>0||this.phase!=="night"||(this.meter=Math.min(100,this.meter+t*this.S.meter),this.meter>=100&&(this.meter=0,this.express=this.S.expressT,this.S=xi(this.s.items,this),this.emit("express")))}you(t){this.s.you=ra(this.s.you+t,.12,1.4)}coin(t,e){t&&(t=Math.round(t*(this.express>0?2:1)),this.s.coins+=t,this.coinsTonight+=t,this.s.n.coins+=t,this.emit("coin",{n:t,at:e}))}exchange(t){let e=this.lift.docked,n=this.S;if(this.bt-=t,this.bt>0)return;let s=this.riders().filter(o=>o.st==="ride"),a=s.find(o=>o.out&&!o.stay);if(a||(a=s.find(o=>(o.tk===e||o.tk===99&&e>0||n.short&&e!==0&&Math.sign(e)===Math.sign(o.tk)&&Math.abs(o.tk)-Math.abs(e)===1)&&!o.stay&&!o.fixed&&!o.asleep&&o.rideT>.25)),a){this.getOff(a,e),this.batch=(this.batch||0)+1,this.bt=.15/n.doors,this.batch===3&&(this.addMeter(16),this.emit("party",{n:3}),this.coin(n.party,a));return}if(this.phase!=="night"&&this.phase!=="after")return;let r=this.people.filter(o=>o.f===e&&o.st==="wait"&&Math.abs(o.x-o.tx)<.7&&!o.refused).sort((o,l)=>o.qi-l.qi);for(let o of r){let l=this.load().n,h=o.tag==="huge"?2:1;if(o.tag==="vip"&&this.riders().some(c=>!c.stay&&!c.noslot)){o.huff||(o.huff=1,this.line(o,"I\u2019ll wait for an empty one."));continue}if(this.riders().some(c=>c.tag==="vip"))break;if(l+h>n.cap){if(h>1)continue;break}this.getOn(o),this.bt=.17/n.doors;return}}getOn(t){let e=new Set(this.riders().map(r=>r.slot)),n=0;for(;e.has(n);)n++;let s=t.w;Object.assign(t,{st:"board",slot:n,t:0,rideT:0,out:!1,qi:void 0}),this.queueUp(t.f);let a=this.def(t.d);t.tag==="sleeper"&&(t.asleep=!0),t.held?(this.s.n.held++,this.you(-.02),this.coin(1,t),this.line(t,this.pick(we.held)),this.emit("held",{p:t}),t.held=!1):!t.visit&&!t.back&&(t.story||this.riders().filter(r=>r.say).length<2)&&this.line(t,a?.in||(this.rnd()<.12?this.pick(we.op):this.rnd()<.55?this.pick(we.in):null)),this.live(),this.emit("board",{p:t,w:s});for(let r of this.s.items)Oe[r.id]?.board?.(this,t,r);a?.on&&a.on(this,t)}getOff(t,e){let n=this.s,s=this.def(t.d),a=t.tk===e||t.tk===99&&e>0||this.S.short&&e!==0&&!t.out&&Math.sign(e)===Math.sign(t.tk),r=t.out&&!a;if(t.out=!1,t.slot=-1,e===0&&!a){Object.assign(t,{st:"come",f:0,x:ur+.1,z:-.7,qi:1e5,t:0}),this.queueUp(0),this.line(t,this.pick(["Not you either?","Okay. Rude.","I\u2019ll wait.","Was it something I said?"])),this.emit("putback",{p:t});return}Object.assign(t,{st:"exit",f:e,x:ur-.1,z:-.8,tx:3.6+this.rnd()*3,tz:-.5-this.rnd()*1.3,t:0,home:!0});let o=a;if(t.tag==="mime"&&(o=Math.sign(e)===(t.good>0?1:-1)),t.back&&(o=e>0),s?.off&&s.off(this,t,e,o)===!0)return;(!t.visit||o)&&(this.left=Math.max(0,this.left-(t.counted?0:1))),t.counted=!0,this.done++,this.live(),(t.res===void 0||t.visit||t.back)&&this.move_in(t,e),n.n[e>0?"up":"down"]++;let l=0,h="";o?(l=1+(this.chain>=3?1:0)+(this.chain>=6?1:0),t.tag==="vip"&&(l+=5),t.back&&(l+=2)):e<0&&t.dir>0&&t.w0>=1&&!n.flags.nobounty&&(l=5,h="bounty",n.flags.bounty=(n.flags.bounty||0)+1),t.heard&&(l+=2+this.S.heard),l=Math.round(l*this.S.coins),this.coin(l,t),this.addMeter(o?5:2);let c;!o&&e<0?c=t.kind==="sorry"||t.kind==="fair"?"Yeah. That\u2019s fair.":s?.bad||(t.kind==="liar"?this.pick(we.liar):this.pick(we.staydown)):!o&&e>0?c=t.dir<0?s?.bad||this.pick(we.stayup):this.pick(["This isn\u2019t mine, but okay.","Close enough!","I\u2019ll walk."]):c=s?.out||this.pick(e>0?we.up:we.down),t.back&&e>0&&t.good>0&&(this.you(-.04),n.n.saved++,this.emit("saved",{p:t})),this.line(t,c),this.emit("out",{p:t,f:e,right:o,n:l,why:h,forced:r});for(let f of n.items)Oe[f.id]?.out?.(this,t,e,o,f)}move_in(t,e){let n=this.s.residents,s={d:t.d,f:e,w:+t.w.toFixed(2),g:t.good,k:t.kind,u:t.dir};if(typeof t.d=="object")return;if(t.res!==void 0&&n[t.res]&&n[t.res].d===t.d){n[t.res]=s;return}let a=n.findIndex(r=>r.d===t.d);if(a>=0){n.splice(a,1);for(let r of this.people)r.res!==void 0&&r.res>a&&r.res--}if(n.push(s),t.res=n.length-1,n.length>260){n.shift();for(let r of this.people)r.res!==void 0&&r.res--}}listen(t){let e=this.lift,n=e.docked===null&&e.hand&&e.held>.42&&this.riders().length>0&&!this.fin;if(this.hush=ra(this.hush+(n?t*3:-t*4),0,1),!n){this.speaker&&(this.speaker.talking=!1,this.speaker=null,this.emit("hushend")),this.lineT=0;return}if(this.lineT>0){if(this.lineT-=t*this.S.talk,this.lineT>0)return;this.speaker&&this.said(this.speaker)}if(!this.speaker||this.speaker.heard||this.speaker.st!=="ride"){let r=this.riders().filter(o=>o.st==="ride"&&!o.heard&&!o.fixed&&o.tag!=="loud").sort((o,l)=>(l.story?9:0)+Math.abs(l.w)-Math.abs(o.w)-(o.story?9:0));if(!this.speaker&&r.length&&this.emit("hush"),this.speaker=r[0]||null,!this.speaker){this.lineT=1e9;return}this.speaker.asleep=!1}let s=this.speaker,a=this.talkOf(s);if(s.line>=a.length){s.heard=!0,this.lineT=.01;return}s.talking=!0,this.line(s,a[s.line],1.05+a[s.line].length*.052),this.lineT=s.sayT,this.emit("talk",{p:s,i:s.line,n:a.length})}talkOf(t){if(t.tl)return t.tl;let e=this.def(t.d);if(e?.talk)return t.tl=typeof e.talk=="function"?e.talk(this,t):e.talk;let n=t.kind==="liar"?gs.liar:t.kind==="charm"||t.kind==="slick"?gs.cold:t.kind==="sorry"?gs.sorry:t.w>=.3?gs.heavy:gs.light;this.used=this.used||new Set;let s=n.filter(r=>!this.used.has(r));if(!s.length){for(let r of n)this.used.delete(r);s=n}let a=this.pick(s);return this.used.add(a),t.tl=a}said(t){t.line++;let e=this.talkOf(t),n=t.line>=e.length,s=1/e.length,a=t.w0;t.kind==="sorry"||t.kind==="fair"?a=t.w0*.12:t.kind==="oops"?a=Math.min(t.w0,.02):t.kind==="liar"||t.kind==="charm"||t.kind==="slick"?a=t.w0:t.w0>.25&&(a=t.w0*.4);let r=t.w0+(a-t.w0)*t.line*s;Math.abs(r-t.w)>.02&&this.emit("lighter",{p:t,from:t.w,to:r}),t.w=Math.min(t.w,r);let o=this.def(t.d);o?.said&&o.said(this,t,t.line,n),n&&(t.heard=!0,t.talking=!1,this.s.flags.listened=1,this.s.n.heard++,this.heardTonight++,this.you(-.012),this.addMeter(10),this.emit("heard",{p:t}),t.w0>.5&&t.w<t.w0*.6&&(this.line(t,this.pick(we.lighter),1.4),this.lineT=1.5),this.speaker=null)}person(t,e){t.t+=e,t.sayT>0&&(t.sayT-=e,t.sayT<=0&&(t.say=null)),t.sad>0&&(t.sad-=e);let n=(s,a=t.tx,r=t.tz)=>{let o=a-t.x,l=r-t.z,h=Math.hypot(o,l);if(h<.02)return t.v=0,!0;let c=Math.min(h,s*e);return t.x+=o/h*c,t.z+=l/h*c,t.v=s,t.face=Math.abs(o)>.05?Math.sign(o):t.face,h<=c};switch(t.st){case"come":{let s=t.sad>0?0:t.tag==="fast"?5:this.S.hurry*2.7;(t.z<-1.7&&t.x>5?(n(s,5.55,Math.max(-1.6,t.tz)),!1):n(s))&&(t.st="wait",t.face=-1),t.wait+=e;break}case"run":if(this.lift.docked!==0){t.st="come";break}(t.z<-1.2?(n(4.6,5.55,-1.15),!1):n(4.6,ur+.35,-.75))&&(this.load().n+1<=this.S.cap?(t.qi=-1,this.getOn(t)):(t.st="come",t.held=!1,this.queueUp(0)));break;case"wait":t.wait+=e,n(3)?(t.v=0,t.face=-1):t.st="wait",t.tag==="vip"&&t.wait>26&&!t.story&&(this.line(t,"I\u2019ll have my driver take the stairs."),t.st="exit",t.tx=7.4,t.tz=-.6,t.leave=!0,this.left=Math.max(0,this.left-1),this.queueUp(t.f));break;case"board":{t.x+=(this.slotX(t.slot)-t.x)*Math.min(1,e*14),t.z+=(this.slotZ(t.slot)-t.z)*Math.min(1,e*14),t.v=2.5,t.face=-1,t.t>.2&&(t.st="ride",t.rideT=0,t.v=0);break}case"ride":{t.rideT+=e;let s=t.stay?Kd[t.d]||[.8,-1.1]:null;t.x+=((s?s[0]:this.slotX(t.slot))-t.x)*Math.min(1,e*9),t.z+=((s?s[1]:this.slotZ(t.slot))-t.z)*Math.min(1,e*9),t.v=0,t.face=t.stay&&t.fixed||t.talking?0:.6,t.asleep&&this.lift.docked!==null&&(this.lastPerfect||this.lift.docked===t.tk&&(t.nap=(t.nap||0)+e)>2.6)&&(t.asleep=!1,t.nap>2.6&&this.line(t,"Mm? Is this me?")),this.tagged(t,e);let a=this.def(t.d);a?.ride&&a.ride(this,t,e);break}case"exit":n(2.6)&&(t.leave?t.st="gone":(t.st="home",t.v=0,t.t=0));break;case"home":if(this.scene&&(t===this.scene.r||t===this.scene.p)){let s=t===this.scene.r?this.scene.p:this.scene.r;t.v=0,s&&(t.face=Math.sign(s.x-t.x)||1);break}if(t.still){t.v=0;break}if(this.fin?.drive){t.stay||n(1.6)&&(t.face=t.slotted%2?-.6:.6);break}t.idle===void 0&&(t.idle=2+this.rnd()*7),(t.idle-=e)<0&&(t.idle=3+this.rnd()*9,this.rnd()<.6?(t.tx=ra(t.x+(this.rnd()-.5)*1.8,3.4,6.7),t.tz=-.45-this.rnd()*1.35):t.face=-t.face||1),n(.9);break;case"climb":this.climbing(t,e);break;case"drop":this.dropping(t,e);break;case"yank":t.y+=e*(3+t.t*16),t.t>1.6&&(t.st="gone");break}}slotX(t){let e=this.S.cap>6?4:3;return t<0?.62:2.42-t%e*(1.52/(e-1)*.86)-Math.floor(t/e)%2*.2}slotZ(t){let e=this.S.cap>6?4:3;return t<0?-.45:-.5-Math.floor(t/e)*.42}tagged(t,e){if(t.tag==="sales"&&t.rideT>5&&!t.sold){let n=this.riders().find(s=>s!==t&&!s.stay&&!s.story&&s.tk&&s.tk!==99&&s.tk!==t.tk&&s.st==="ride");n&&(t.sold=!0,n.tk=t.tk,this.line(t,"You\u2019d be your own boss!"),this.line(n,"Huh. Okay. I\u2019m in."),this.emit("sold",{p:t,o:n}))}else if(t.tag==="thief")t.st2=(t.st2||0)+e,t.st2>2.4&&this.s.coins>0&&(t.st2=0,this.s.coins--,t.loot=(t.loot||0)+1,this.emit("steal",{p:t}));else if(t.tag==="bomb"&&(t.fuse=(t.fuse??16)-e,t.fuse<=0&&!t.blown)){t.blown=!0,this.emit("boom",{p:t});let n=this.lift.y;for(let s of this.riders())s.stay||(s.st="come",s.f=0,s.x=5.55,s.z=-3-this.rnd()*3,s.slot=-1,s.qi=void 0,s.tag=s===t?"":s.tag,s.sooty=!0);this.lift.v+=9,this.lift.docked=null,this.queueUp(0),this.line(t,"Told you.",2)}}climber(t){let e=this.s,n=e.residents.map((o,l)=>({r:o,i:l})).filter(({r:o})=>o.f<0&&this.def(o.d)&&!this.people.some(l=>l.d===o.d&&(l.st==="climb"||l.st==="drop"||l.st==="ride"||l.st==="wait"||l.st==="board"||l.st==="come"))),s=n.filter(({r:o})=>o.u>0||o.k==="oops"||o.k==="charm"||o.k==="fair"||o.g>0),a=s.length?this.pick(s):n.length?this.pick(n):null;if(!a)return null;let r=this.people.find(o=>o.d===a.r.d&&o.st==="home");return r||(r=this.make(this.def(a.r.d),{res:a.i,w:a.r.w}),this.people.push(r)),Object.assign(r,{st:"climb",y:t??e.lo-.4,x:2.1-this.rnd()*1.3,z:-1.5,tk:null,back:!0,t:0,hits:0,near:0,counted:!0,line:0,heard:!1,tl:null,visit:!1}),this.emit("climb",{p:r}),this.rnd()<.6&&this.line(r,this.pick(we.climb),2),r}climbing(t,e){let n=this.lift,s=t.y-n.y,a=this.S;if(t.y+=e*.2*(this.night?.climbV||1)*(this.toCome<=0&&this.night?.kind!=="climb"?2:1),t.v=1,Math.abs(s)<.62){if(Math.abs(n.v)>1.5){this.s.n.thump++,this.thumps++,t.hits++,t.st="drop",t.vy=n.v*.6-1,t.t=0,t.spin=(this.rnd()-.5)*14,this.you(this.s.flags.know?.03:.008),this.coin(a.thump,t),this.emit("thump",{p:t,v:n.v}),this.addMeter(4);for(let r of this.s.items)Oe[r.id]?.thump?.(this,t,r);return}t.near+=e,t.near>.22&&this.load().n+1<=a.cap&&(t.f=0,t.tk=99,this.getOn(t),this.line(t,this.pick(we.climbin)),this.emit("climbin",{p:t}))}else t.near=0;t.st==="climb"&&t.y>=0&&(Object.assign(t,{st:"come",f:0,x:ur+.2,z:-.9,tk:99,qi:1e5,t:0}),this.queueUp(0),this.line(t,"I\u2019d like to try again."),this.emit("climbed",{p:t}),this.left++,t.counted=!1)}dropping(t,e){t.vy=Math.max(-9,(t.vy??0)-13*e),t.y+=t.vy*e;let n=this.lift,s=n.y+.78;if(t.fall&&t.y<s+.1&&t.y>n.y&&this.load().n+1<=this.S.cap){t.st="board",t.fall=!1,t.f=0,t.tk=99,t.back=!0,this.getOn(t),this.s.n.caught++,this.emit("caught",{p:t}),this.line(t,"Oh. \u2026Okay.");return}if(t.y<=this.s.lo-.1&&t.trap){t.y=void 0,t.trap=!1,t.spin=0,t.flat=1,this.emit("splat",{p:t}),t.out=t.tk!==this.s.lo,this.getOff(t,this.s.lo);return}if(t.y<=this.s.lo-.1){t.y=void 0,this.emit("splat",{p:t}),Object.assign(t,{st:"home",f:this.s.lo,x:3.4+this.rnd()*2,z:-.7,tk:null,back:!1,t:0,spin:0,flat:1}),t.tx=t.x,t.tz=t.z;let a=this.s.residents[t.res];a&&(a.f=this.s.lo),t.fell&&(this.left=Math.max(0,this.left))}}faller(){let t=this.s,e=t.residents.map((a,r)=>({r:a,i:r})).filter(({r:a})=>a.f>0&&a.k==="sorry"&&a.w>.5&&this.def(a.d));if(!e.length)return null;let n=this.pick(e),s=this.people.find(a=>a.d===n.r.d);return s&&s.st!=="home"?null:(s||(s=this.make(this.def(n.r.d),{res:n.i,w:n.r.w}),this.people.push(s)),Object.assign(s,{st:"drop",fall:!0,fell:!0,y:n.r.f+.1,x:1.6,z:-.6,vy:.6,t:0,spin:0,counted:!0,back:!0,line:0,heard:!1,tl:null}),this.line(s,this.pick(we.fall),2.4),this.emit("fall",{p:s}),s)}nightly(t){let e=this.night,n=this.S;if(this.stairsing){this.lostT+=t,this.lostT>2.6&&!this.over&&this.lose();return}this.next-=t;let s=e.n-(e.guests||0),a=this.toCome-this.held,r=s>0?1-a/s:1;a>0&&this.next<=0&&(this.arrive(),this.next=(e.gap[0]+(e.gap[1]-e.gap[0])*r)*n.gap*(.7+this.rnd()*.6)),this.mob.length?(this.mobT-=t)<=0&&(this.arrive(!1,this.mob.shift()),this.mobT=.24+this.rnd()*.22):e.rush?.length&&this.crowdT===0&&!this.call&&(r>=e.rush[0].at||a<=0)&&this.rush(e.rush.shift().k),a>0&&this.next>.7&&!this.mob.length&&!this.people.some(c=>["come","wait","run","board"].includes(c.st)||c.st==="ride"&&!c.stay)&&(this.next=.6),this.toCome>0&&(this.climbT-=t)<=0&&(this.climber(),this.climbT=e.climb[1]*(.7+this.rnd()*.6)),this.toCome>0&&(this.fallT-=t)<=0&&(this.faller(),this.fallT=e.fall[1]*(.7+this.rnd()*.6));let o=this.people.filter(c=>c.f===0&&(c.st==="wait"||c.st==="come")).length,l=(e.cap||6)+n.crowd;this.crowd=o,this.crowdCap=l;let h=n.crowdT*(this.s.set.easy?2:1);o>l?(this.crowdT===0&&this.emit("crowd"),this.crowdT+=t,this.crowdT>=h&&!e.nofail&&this.stairs()):this.crowdT>0&&(this.crowdT=Math.max(0,this.crowdT-t*2.5),this.crowdT===0&&this.emit("calm")),this.crowdLim=h,this.toCome<=0&&!e.hold&&!this.scene&&!this.people.some(c=>["come","wait","run","board","climb","drop","yank"].includes(c.st)||c.st==="ride"&&!c.stay)&&this.win()}stairs(){if(this.S.spare){let t=this.S.spare;t.k=1,this.S=xi(this.s.items,this),this.crowdT=0,this.emit("spare",{id:t.id}),this.waiting(0).slice(-6).forEach(e=>{e.st="exit",e.leave=!0,e.tx=7.5,e.tz=-.8,this.left=Math.max(0,this.left-1)}),this.queueUp(0);return}this.stairsing=!0,this.lostT=0,this.s.n.stairs++,this.emit("stairs",{n:this.crowd});for(let t of this.people)t.f===0&&(t.st==="wait"||t.st==="come")&&(t.st="exit",t.leave=!0,t.tx=7.5,t.tz=-.7-this.rnd()*.4,t.t=-this.rnd()*.5)}lose(){let t=this.s;this.over="lost",this.phase="over",this.emit("lost",{week:t.week,night:t.night,name:Sn[t.night],done:this.done,streak:t.streak||0,record:(t.streak||0)>=(t.best||0)}),t.streak=0,t.clock++,t.n.nights++,t.fails=(t.fails||0)+1;for(let e of[...this.queue.map(n=>n.id),...this.people.filter(n=>n.story&&!n.counted&&!n.stay&&!n.finished).map(n=>n.story)])t.beats[e]&&(t.beats[e]=0);this.last={week:t.week,night:t.night,items:t.items.slice()},t.items=this.keepOne(),t.coins=Math.floor(t.coins/2),t.night=0,t.runSeed++,this.lift.hand=null}keepOne(){let t=this.s.items;if(!this.S.purse)return[];let e=t.filter(n=>n.id!=="purse").pop();return[t.find(n=>n.id==="purse"),e].filter(Boolean).map(n=>({id:n.id,k:0}))}live(){this.S=xi(this.s.items,this)}monday(){this.fin=null,this.night=null,this.scene=null,this.hush=0,this.lift=or(0),this.lastDock=0,this.people=[],this.crowdT=0,this.meter=this.express=this.chain=0,this.S=xi(this.s.items,this),this.begin()}again(){this.over=null,this.stairsing=!1,this.people=this.people.filter(t=>t.st==="ride"&&t.stay),this.settle(),this.S=xi(this.s.items,this),this.s.fails&&this.s.week>0?this.offer(!0):this.begin()}win(){let t=this.s,e=this.night;t.n.nights++,t.clock++,this.over=null,t.streak=(t.streak||0)+1,t.best=Math.max(t.best||0,t.streak),this.emit("clear",{week:t.week,night:t.night,name:Sn[t.night],coins:this.coinsTonight}),e.won?.(this);for(let n of t.items)Oe[n.id]?.end?.(this,n);t.night++,t.night>=7&&(t.night=0,t.week++,t.n.weeks++,t.items=this.keepOne(),t.fails=0,t.runSeed++,this.S=xi(t.items,this),this.emit("week",{week:t.week})),this.express=0,this.crowdT=0,!e.ending&&this.offer()}offer(t){let e=this.s;this.phase="after",this.pity=!!t;let n=new Set(e.items.map(o=>o.id)),s=e.week,a=Object.entries(Oe).filter(([o,l])=>(!n.has(o)||l.stack)&&(l.week||1)<=s&&!l.hidden&&(!l.when||l.when(this))),r=[];for(;r.length<3&&a.length;){let o=a.reduce((c,[,f])=>c+(f.odds||1),0),l=this.rnd()*o,h=0;for(;h<a.length-1&&(l-=a[h][1].odds||1,!(l<=0));h++);r.push(a.splice(h,1)[0][0])}this.offers=r.map((o,l)=>({id:o,cost:0,gone:!1,i:l})),this.took=0,this.price(),this.emit("offer",{offers:this.offers})}price(){for(let t of this.offers)t.cost=this.took===0?0:6+this.took*6-(this.S.haggle||0)}take(t){let e=this.offers?.[t];return!e||e.gone||this.s.coins<e.cost?!1:(this.s.coins-=e.cost,e.gone=!0,this.took++,this.gain(e.id),this.price(),!0)}gain(t){let e={id:t,k:0};this.s.items.push(e),this.s.found[t]=(this.s.found[t]||0)+1,this.S=xi(this.s.items,this),Oe[t].take?.(this,e),this.S=xi(this.s.items,this),this.emit("item",{id:t})}phone(t){if(this.call){this.callT-=t,this.callT<=0&&(this.call.i++,this.call.i>=this.call.lines.length?(this.emit("hangup",{who:this.call.who}),this.call.done?.(this),this.call=null,this.callT=1):this.callLine());return}if(this.callT>0){this.callT-=t;return}if(this.mob?.length||this.crowdT>0){this.callT=1.6;return}let e=this.calls.find(n=>this.phase==="night"&&this.t>(n.at||3));e&&(this.calls.splice(this.calls.indexOf(e),1),this.call={...e,i:0},this.emit("ring",{who:e.who}),this.callLine(.9))}callLine(t=0){let e=this.call.lines[this.call.i];this.callT=t+1.3+e.length*.05,this.emit("phone",{who:this.call.who,text:e,t:this.callT,delay:t})}freeze(){let t=this.lift;return{s:this.s,phase:this.phase,opened:this.opened,g:this.phase==="night"&&!this.fin&&!this.night.script?{plan:{...this.night,script:void 0,won:void 0,calls:void 0,kind:this.night.kind},t:this.t,left:this.left,toCome:this.toCome,next:this.next,done:this.done,crowdT:this.crowdT,queue:this.queue,climbT:this.climbT,fallT:this.fallT,chain:this.chain,meter:this.meter,coinsTonight:this.coinsTonight,mob:this.mob,lift:{y:t.y,docked:t.docked},calls:this.calls.map(e=>e.id).filter(Boolean),people:this.people.filter(e=>!["home","exit","gone","yank","drop"].includes(e.st)).map(e=>{let{say:n,sayT:s,tl:a,...r}=e;return r})}:null,offers:this.phase==="after"?this.offers:null,took:this.took}}thaw(t){if(t.phase==="night"&&t.g){this.opened=!0;let e=Fl(this.s,this,!0);this.begin({...e,...t.g.plan,script:e.script,won:e.won,start:0,calls:[]}),this.drain();let n=t.g;Object.assign(this,{t:n.t,left:n.left,toCome:n.toCome,next:Math.max(1,n.next),done:n.done,crowdT:Math.min(n.crowdT,4),queue:n.queue,climbT:n.climbT,fallT:n.fallT,chain:n.chain,meter:n.meter,coinsTonight:n.coinsTonight,mob:n.mob||[]}),this.lift=or(n.lift.docked??Math.round(n.lift.y)),this.lastDock=this.lift.docked,this.people=this.people.filter(s=>s.st==="home"&&!n.people.some(a=>a.d===s.d));for(let s of n.people)s.uid=this.uid++,s.st==="board"&&(s.st="ride"),s.st==="run"&&(s.st="come",s.held=!1),this.people.push({say:null,sayT:0,...s});return this.queueUp(0),this.calls=n.calls.map(s=>Ol.find(a=>a.id===s)).filter(Boolean).map(s=>({...s})),!0}return t.phase==="after"&&t.offers?(this.opened=!0,this.settle(),Bl(this.s,this),this.phase="after",this.offers=t.offers,this.took=t.took||0,this.price(),!0):!1}};var C0=0,Mh=1,P0=2;var La=1,k0=2,Hs=3,Dn=0,ni=1,Si=2,as=0,Gs=1,Na=2,wh=3,Sh=4,Ua=5;var rs=100,D0=101,L0=102,N0=103,U0=104,O0=200,Oa=201,F0=202,B0=203,Th=204,Vs=205,z0=206,H0=207,G0=208,V0=209,W0=210,X0=211,q0=212,Y0=213,$0=214,Gr=0,Vr=1,Wr=2,Ds=3,Xr=4,qr=5,Yr=6,$r=7,Eh=0,Z0=1,J0=2,Ti=0,Ah=1,Rh=2,Ih=3,Ch=4,Ph=5,kh=6,Dh=7;var Lh=300,xn=301,Ln=302,Fa=303,Ba=304,Zr=1e3,Ji=1001,Jr=1002,ve=1003,Mo=1004;var Nh=1005;var Pe=1006,K0=1007;var bn=1008;var fi=1009,Uh=1010,Oh=1011,Ws=1012,wo=1013,zi=1014,Ei=1015,Hi=1016,So=1017,To=1018,os=1020,Fh=35902,Bh=35899,zh=1021,Hh=1022,Gi=1023,ji=1026,nn=1027,Gh=1028,Eo=1029,Nn=1030,Ao=1031;var Ro=1033,za=33776,Ha=33777,Ga=33778,Va=33779,Io=35840,Co=35841,Po=35842,ko=35843,Do=36196,Lo=37492,No=37496,Uo=37488,Oo=37489,Wa=37490,Fo=37491,Bo=37808,zo=37809,Ho=37810,Go=37811,Vo=37812,Wo=37813,Xo=37814,qo=37815,Yo=37816,$o=37817,Zo=37818,Jo=37819,Ko=37820,jo=37821,Qo=36492,tl=36494,el=36495,il=36283,nl=36284,Xa=36285,sl=36286;var da=2300,Kr=2301,zr=2302,fh=2303,ph=2400,mh=2401,gh=2402;var j0=3200;var Vh=0,Q0=1,si="",ci="srgb",Qn="srgb-linear",fa="linear",ae="srgb";var Hr=7680;var tu=519,eu=512,iu=513,nu=514,Wh=515,su=516,au=517,Xh=518,qh=519,ru=35044,ls=35048;var Vi="300 es",vi=2e3,pa=2001;function Qd(i){for(let t=i.length-1;t>=0;--t)if(i[t]>=65535)return!0;return!1}var tf={Int8Array,Uint8Array,Uint8ClampedArray,Int16Array,Uint16Array,Int32Array,Uint32Array,Float32Array,Float64Array};typeof Float16Array<"u"&&(tf.Float16Array=Float16Array);function ef(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}function ma(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function ou(){let i=ma("canvas");return i.style.display="block",i}var e0={},Ls=null;function Yh(...i){let t="THREE."+i.shift();Ls?Ls("log",t,...i):console.log(t,...i)}function lu(i){let t=i[0];if(typeof t=="string"&&t.startsWith("TSL:")){let e=i[1];e&&e.isStackTrace?i[0]+=" "+e.getLocation():i[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return i}function Ot(...i){i=lu(i);let t="THREE."+i.shift();if(Ls)Ls("warn",t,...i);else{let e=i[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...i)}}function Ut(...i){i=lu(i);let t="THREE."+i.shift();if(Ls)Ls("error",t,...i);else{let e=i[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...i)}}function Ki(...i){let t=i.join(" ");t in e0||(e0[t]=!0,Ot(...i))}function hu(i,t,e){return new Promise(function(n,s){function a(){switch(i.clientWaitSync(t,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(a,e);break;default:n()}}setTimeout(a,e)})}var cu={[Gr]:Gr,[Wr]:Yr,[Xr]:Xr,[Ds]:qr,[Vr]:Vr,[Yr]:Wr,[$r]:$r,[qr]:Ds},Qi=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){let n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){let n=this._listeners;if(n===void 0)return;let s=n[t];if(s!==void 0){let a=s.indexOf(e);a!==-1&&s.splice(a,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let n=e[t.type];if(n!==void 0){t.target=this;let s=n.slice(0);for(let a=0,r=s.length;a<r;a++)s[a].call(this,t);t.target=null}}},$e=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var Hl=Math.PI/180,jr=180/Math.PI;function qa(){let i=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return($e[i&255]+$e[i>>8&255]+$e[i>>16&255]+$e[i>>24&255]+"-"+$e[t&255]+$e[t>>8&255]+"-"+$e[t>>16&15|64]+$e[t>>24&255]+"-"+$e[e&63|128]+$e[e>>8&255]+"-"+$e[e>>16&255]+$e[e>>24&255]+$e[n&255]+$e[n>>8&255]+$e[n>>16&255]+$e[n>>24&255]).toLowerCase()}function Zt(i,t,e){return Math.max(t,Math.min(e,i))}function nf(i,t){return(i%t+t)%t}function Gl(i,t,e){return(1-e)*i+e*t}function al(i){return Math.pow(2,Math.floor(Math.log2(i)))}function $h(i){switch(i.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function sf(i,t){if(t.constructor===Float32Array||typeof Float16Array<"u"&&t.constructor===Float16Array)return i;let e=$h(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(i/e,-1)}function af(i,t){if(t.constructor===Float32Array||typeof Float16Array<"u"&&t.constructor===Float16Array)return i;let e=$h(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(i*e)}var tc=class tc{constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,s=t.elements;return this.x=s[0]*e+s[3]*n+s[6],this.y=s[1]*e+s[4]*n+s[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Zt(this.x,t.x,e.x),this.y=Zt(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=Zt(this.x,t,e),this.y=Zt(this.y,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Zt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Zt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),s=Math.sin(e),a=this.x-t.x,r=this.y-t.y;return this.x=a*n-r*s+t.x,this.y=a*s+r*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}};tc.prototype.isVector2=!0;var Jt=tc,ei=class{constructor(t=0,e=0,n=0,s=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=s}static slerpFlat(t,e,n,s,a,r,o){let l=n[s+0],h=n[s+1],c=n[s+2],f=n[s+3],d=a[r+0],p=a[r+1],u=a[r+2],y=a[r+3];if(f!==y||l!==d||h!==p||c!==u){let m=l*d+h*p+c*u+f*y;m<0&&(d=-d,p=-p,u=-u,y=-y,m=-m);let g=1-o;if(m<.9995){let M=Math.acos(m),E=Math.sin(M);g=Math.sin(g*M)/E,o=Math.sin(o*M)/E,l=l*g+d*o,h=h*g+p*o,c=c*g+u*o,f=f*g+y*o}else{l=l*g+d*o,h=h*g+p*o,c=c*g+u*o,f=f*g+y*o;let M=1/Math.sqrt(l*l+h*h+c*c+f*f);l*=M,h*=M,c*=M,f*=M}}t[e]=l,t[e+1]=h,t[e+2]=c,t[e+3]=f}static multiplyQuaternionsFlat(t,e,n,s,a,r){let o=n[s],l=n[s+1],h=n[s+2],c=n[s+3],f=a[r],d=a[r+1],p=a[r+2],u=a[r+3];return t[e]=o*u+c*f+l*p-h*d,t[e+1]=l*u+c*d+h*f-o*p,t[e+2]=h*u+c*p+o*d-l*f,t[e+3]=c*u-o*f-l*d-h*p,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,s){return this._x=t,this._y=e,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,s=t._y,a=t._z,r=t._order,o=Math.cos,l=Math.sin,h=o(n/2),c=o(s/2),f=o(a/2),d=l(n/2),p=l(s/2),u=l(a/2);switch(r){case"XYZ":this._x=d*c*f+h*p*u,this._y=h*p*f-d*c*u,this._z=h*c*u+d*p*f,this._w=h*c*f-d*p*u;break;case"YXZ":this._x=d*c*f+h*p*u,this._y=h*p*f-d*c*u,this._z=h*c*u-d*p*f,this._w=h*c*f+d*p*u;break;case"ZXY":this._x=d*c*f-h*p*u,this._y=h*p*f+d*c*u,this._z=h*c*u+d*p*f,this._w=h*c*f-d*p*u;break;case"ZYX":this._x=d*c*f-h*p*u,this._y=h*p*f+d*c*u,this._z=h*c*u-d*p*f,this._w=h*c*f+d*p*u;break;case"YZX":this._x=d*c*f+h*p*u,this._y=h*p*f+d*c*u,this._z=h*c*u-d*p*f,this._w=h*c*f-d*p*u;break;case"XZY":this._x=d*c*f-h*p*u,this._y=h*p*f-d*c*u,this._z=h*c*u+d*p*f,this._w=h*c*f+d*p*u;break;default:Ot("Quaternion: .setFromEuler() encountered an unknown order: "+r)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,s=Math.sin(n);return this._x=t.x*s,this._y=t.y*s,this._z=t.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],s=e[4],a=e[8],r=e[1],o=e[5],l=e[9],h=e[2],c=e[6],f=e[10],d=n+o+f;if(d>0){let p=.5/Math.sqrt(d+1);this._w=.25/p,this._x=(c-l)*p,this._y=(a-h)*p,this._z=(r-s)*p}else if(n>o&&n>f){let p=2*Math.sqrt(1+n-o-f);this._w=(c-l)/p,this._x=.25*p,this._y=(s+r)/p,this._z=(a+h)/p}else if(o>f){let p=2*Math.sqrt(1+o-n-f);this._w=(a-h)/p,this._x=(s+r)/p,this._y=.25*p,this._z=(l+c)/p}else{let p=2*Math.sqrt(1+f-n-o);this._w=(r-s)/p,this._x=(a+h)/p,this._y=(l+c)/p,this._z=.25*p}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(Zt(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let s=Math.min(1,e/n);return this.slerp(t,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,s=t._y,a=t._z,r=t._w,o=e._x,l=e._y,h=e._z,c=e._w;return this._x=n*c+r*o+s*h-a*l,this._y=s*c+r*l+a*o-n*h,this._z=a*c+r*h+n*l-s*o,this._w=r*c-n*o-s*l-a*h,this._onChangeCallback(),this}slerp(t,e){let n=t._x,s=t._y,a=t._z,r=t._w,o=this.dot(t);o<0&&(n=-n,s=-s,a=-a,r=-r,o=-o);let l=1-e;if(o<.9995){let h=Math.acos(o),c=Math.sin(h);l=Math.sin(l*h)/c,e=Math.sin(e*h)/c,this._x=this._x*l+n*e,this._y=this._y*l+s*e,this._z=this._z*l+a*e,this._w=this._w*l+r*e,this._onChangeCallback()}else this._x=this._x*l+n*e,this._y=this._y*l+s*e,this._z=this._z*l+a*e,this._w=this._w*l+r*e,this.normalize();return this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),a=Math.sqrt(n);return this.set(s*Math.sin(t),s*Math.cos(t),a*Math.sin(e),a*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},ec=class ec{constructor(t=0,e=0,n=0){this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(i0.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(i0.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,s=this.z,a=t.elements;return this.x=a[0]*e+a[3]*n+a[6]*s,this.y=a[1]*e+a[4]*n+a[7]*s,this.z=a[2]*e+a[5]*n+a[8]*s,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,s=this.z,a=t.elements,r=1/(a[3]*e+a[7]*n+a[11]*s+a[15]);return this.x=(a[0]*e+a[4]*n+a[8]*s+a[12])*r,this.y=(a[1]*e+a[5]*n+a[9]*s+a[13])*r,this.z=(a[2]*e+a[6]*n+a[10]*s+a[14])*r,this}applyQuaternion(t){let e=this.x,n=this.y,s=this.z,a=t.x,r=t.y,o=t.z,l=t.w,h=2*(r*s-o*n),c=2*(o*e-a*s),f=2*(a*n-r*e);return this.x=e+l*h+r*f-o*c,this.y=n+l*c+o*h-a*f,this.z=s+l*f+a*c-r*h,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,s=this.z,a=t.elements;return this.x=a[0]*e+a[4]*n+a[8]*s,this.y=a[1]*e+a[5]*n+a[9]*s,this.z=a[2]*e+a[6]*n+a[10]*s,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Zt(this.x,t.x,e.x),this.y=Zt(this.y,t.y,e.y),this.z=Zt(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=Zt(this.x,t,e),this.y=Zt(this.y,t,e),this.z=Zt(this.z,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Zt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,s=t.y,a=t.z,r=e.x,o=e.y,l=e.z;return this.x=s*l-a*o,this.y=a*r-n*l,this.z=n*o-s*r,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return Vl.copy(this).projectOnVector(t),this.sub(Vl)}reflect(t){return this.sub(Vl.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Zt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,s=this.z-t.z;return e*e+n*n+s*s}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let s=Math.sin(e)*t;return this.x=s*Math.sin(n),this.y=Math.cos(e)*t,this.z=s*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),s=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=s,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}};ec.prototype.isVector3=!0;var U=ec,Vl=new U,i0=new ei,ic=class ic{constructor(t,e,n,s,a,r,o,l,h){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,s,a,r,o,l,h)}set(t,e,n,s,a,r,o,l,h){let c=this.elements;return c[0]=t,c[1]=s,c[2]=o,c[3]=e,c[4]=a,c[5]=l,c[6]=n,c[7]=r,c[8]=h,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,s=e.elements,a=this.elements,r=n[0],o=n[3],l=n[6],h=n[1],c=n[4],f=n[7],d=n[2],p=n[5],u=n[8],y=s[0],m=s[3],g=s[6],M=s[1],E=s[4],b=s[7],w=s[2],v=s[5],x=s[8];return a[0]=r*y+o*M+l*w,a[3]=r*m+o*E+l*v,a[6]=r*g+o*b+l*x,a[1]=h*y+c*M+f*w,a[4]=h*m+c*E+f*v,a[7]=h*g+c*b+f*x,a[2]=d*y+p*M+u*w,a[5]=d*m+p*E+u*v,a[8]=d*g+p*b+u*x,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],s=t[2],a=t[3],r=t[4],o=t[5],l=t[6],h=t[7],c=t[8];return e*r*c-e*o*h-n*a*c+n*o*l+s*a*h-s*r*l}invert(){let t=this.elements,e=t[0],n=t[1],s=t[2],a=t[3],r=t[4],o=t[5],l=t[6],h=t[7],c=t[8],f=c*r-o*h,d=o*l-c*a,p=h*a-r*l,u=e*f+n*d+s*p;if(u===0)return this.set(0,0,0,0,0,0,0,0,0);let y=1/u;return t[0]=f*y,t[1]=(s*h-c*n)*y,t[2]=(o*n-s*r)*y,t[3]=d*y,t[4]=(c*e-s*l)*y,t[5]=(s*a-o*e)*y,t[6]=p*y,t[7]=(n*l-h*e)*y,t[8]=(r*e-n*a)*y,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,s,a,r,o){let l=Math.cos(a),h=Math.sin(a);return this.set(n*l,n*h,-n*(l*r+h*o)+r+t,-s*h,s*l,-s*(-h*r+l*o)+o+e,0,0,1),this}scale(t,e){return Ki("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Wl.makeScale(t,e)),this}rotate(t){return Ki("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Wl.makeRotation(-t)),this}translate(t,e){return Ki("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Wl.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let s=0;s<9;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}};ic.prototype.isMatrix3=!0;var Bt=ic,Wl=new Bt,n0=new Bt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),s0=new Bt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function rf(){let i={enabled:!0,workingColorSpace:Qn,spaces:{},convert:function(s,a,r){return this.enabled===!1||a===r||!a||!r||(this.spaces[a].transfer===ae&&(s.r=mn(s.r),s.g=mn(s.g),s.b=mn(s.b)),this.spaces[a].primaries!==this.spaces[r].primaries&&(s.applyMatrix3(this.spaces[a].toXYZ),s.applyMatrix3(this.spaces[r].fromXYZ)),this.spaces[r].transfer===ae&&(s.r=ks(s.r),s.g=ks(s.g),s.b=ks(s.b))),s},workingToColorSpace:function(s,a){return this.convert(s,this.workingColorSpace,a)},colorSpaceToWorking:function(s,a){return this.convert(s,a,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===si?fa:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,a=this.workingColorSpace){return s.fromArray(this.spaces[a].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,a,r){return s.copy(this.spaces[r].fromXYZ).multiply(this.spaces[a].toXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[Qn]:{primaries:t,whitePoint:n,transfer:fa,toXYZ:n0,fromXYZ:s0,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:ci},outputColorSpaceConfig:{drawingBufferColorSpace:ci}},[ci]:{primaries:t,whitePoint:n,transfer:ae,toXYZ:n0,fromXYZ:s0,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:ci}}}),i}var jt=rf();function mn(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function ks(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}var bs,Qr=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{bs===void 0&&(bs=ma("canvas")),bs.width=t.width,bs.height=t.height;let s=bs.getContext("2d");t instanceof ImageData?s.putImageData(t,0,0):s.drawImage(t,0,0,t.width,t.height),n=bs}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=ma("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let s=n.getImageData(0,0,t.width,t.height),a=s.data;for(let r=0;r<a.length;r++)a[r]=mn(a[r]/255)*255;return n.putImageData(s,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(mn(e[n]/255)*255):e[n]=mn(e[n]);return{data:e,width:t.width,height:t.height}}else return Ot("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},of=0,Ns=class{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:of++}),this.uuid=qa(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let a;if(Array.isArray(s)){a=[];for(let r=0,o=s.length;r<o;r++)s[r].isDataTexture?a.push(Xl(s[r].image)):a.push(Xl(s[r]))}else a=Xl(s);n.url=a}return e||(t.images[this.uuid]=n),n}};function Xl(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?Qr.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(Ot("Texture: Unable to serialize Texture."),{})}var lf=0,ql=new U,Ge=class i extends Qi{constructor(t=i.DEFAULT_IMAGE,e=i.DEFAULT_MAPPING,n=Ji,s=Ji,a=Pe,r=bn,o=Gi,l=fi,h=i.DEFAULT_ANISOTROPY,c=si){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:lf++}),this.uuid=qa(),this.name="",this.source=new Ns(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=a,this.minFilter=r,this.anisotropy=h,this.format=o,this.internalFormat=null,this.type=l,this.offset=new Jt(0,0),this.repeat=new Jt(1,1),this.center=new Jt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Bt,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=c,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(ql).x}get height(){return this.source.getSize(ql).y}get depth(){return this.source.getSize(ql).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let n=t[e];if(n===void 0){Ot(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){Ot(`Texture.setValues(): property '${e}' does not exist.`);continue}s&&n&&s.isVector2&&n.isVector2||s&&n&&s.isVector3&&n.isVector3||s&&n&&s.isMatrix3&&n.isMatrix3?s.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==Lh)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case Zr:t.x=t.x-Math.floor(t.x);break;case Ji:t.x=t.x<0?0:1;break;case Jr:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case Zr:t.y=t.y-Math.floor(t.y);break;case Ji:t.y=t.y<0?0:1;break;case Jr:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};Ge.DEFAULT_IMAGE=null;Ge.DEFAULT_MAPPING=Lh;Ge.DEFAULT_ANISOTROPY=1;var nc=class nc{constructor(t=0,e=0,n=0,s=1){this.x=t,this.y=e,this.z=n,this.w=s}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,s){return this.x=t,this.y=e,this.z=n,this.w=s,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,s=this.z,a=this.w,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*s+r[12]*a,this.y=r[1]*e+r[5]*n+r[9]*s+r[13]*a,this.z=r[2]*e+r[6]*n+r[10]*s+r[14]*a,this.w=r[3]*e+r[7]*n+r[11]*s+r[15]*a,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){let e=Zt(t.w,-1,1);this.w=2*Math.acos(e);let n=Math.sqrt(1-e*e);return n<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/n,this.y=t.y/n,this.z=t.z/n),this}setAxisAngleFromRotationMatrix(t){let e,n,s,a,l=t.elements,h=l[0],c=l[4],f=l[8],d=l[1],p=l[5],u=l[9],y=l[2],m=l[6],g=l[10];if(Math.abs(c-d)<.01&&Math.abs(f-y)<.01&&Math.abs(u-m)<.01){if(Math.abs(c+d)<.1&&Math.abs(f+y)<.1&&Math.abs(u+m)<.1&&Math.abs(h+p+g-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let E=(h+1)/2,b=(p+1)/2,w=(g+1)/2,v=(c+d)/4,x=(f+y)/4,T=(u+m)/4;return E>b&&E>w?E<.01?(n=0,s=.707106781,a=.707106781):(n=Math.sqrt(E),s=v/n,a=x/n):b>w?b<.01?(n=.707106781,s=0,a=.707106781):(s=Math.sqrt(b),n=v/s,a=T/s):w<.01?(n=.707106781,s=.707106781,a=0):(a=Math.sqrt(w),n=x/a,s=T/a),this.set(n,s,a,e),this}let M=Math.sqrt((m-u)*(m-u)+(f-y)*(f-y)+(d-c)*(d-c));return Math.abs(M)<.001&&(M=1),this.x=(m-u)/M,this.y=(f-y)/M,this.z=(d-c)/M,this.w=Math.acos((h+p+g-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Zt(this.x,t.x,e.x),this.y=Zt(this.y,t.y,e.y),this.z=Zt(this.z,t.z,e.z),this.w=Zt(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=Zt(this.x,t,e),this.y=Zt(this.y,t,e),this.z=Zt(this.z,t,e),this.w=Zt(this.w,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Zt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};nc.prototype.isVector4=!0;var se=nc,to=class extends Qi{constructor(t=1,e=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Pe,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=n.depth,this.scissor=new se(0,0,t,e),this.scissorTest=!1,this.viewport=new se(0,0,t,e),this.textures=[];let s=n.count;for(let a=0;a<s;a++)this.textures[a]=new Ge({width:t,height:e,depth:n.depth}),this.textures[a].isRenderTargetTexture=!0,this.textures[a].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(t={}){let e={minFilter:Pe,generateMipmaps:!1,flipY:!1,internalFormat:null};t.mapping!==void 0&&(e.mapping=t.mapping),t.wrapS!==void 0&&(e.wrapS=t.wrapS),t.wrapT!==void 0&&(e.wrapT=t.wrapT),t.wrapR!==void 0&&(e.wrapR=t.wrapR),t.magFilter!==void 0&&(e.magFilter=t.magFilter),t.minFilter!==void 0&&(e.minFilter=t.minFilter),t.format!==void 0&&(e.format=t.format),t.type!==void 0&&(e.type=t.type),t.anisotropy!==void 0&&(e.anisotropy=t.anisotropy),t.colorSpace!==void 0&&(e.colorSpace=t.colorSpace),t.flipY!==void 0&&(e.flipY=t.flipY),t.generateMipmaps!==void 0&&(e.generateMipmaps=t.generateMipmaps),t.mipmapsAutoUpdate!==void 0&&(e.mipmapsAutoUpdate=t.mipmapsAutoUpdate),t.internalFormat!==void 0&&(e.internalFormat=t.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(e)}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}set depthTexture(t){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),t!==null&&t.renderTarget===null&&(t.renderTarget=this),this._depthTexture=t}get depthTexture(){return this._depthTexture}setSize(t,e,n=1){if(this.width!==t||this.height!==e||this.depth!==n){this.width=t,this.height=e,this.depth=n;for(let a=0,r=this.textures.length;a<r;a++){let o=this.textures[a],l=o.images?o.images[0]:o.image;l.width=t,l.height=e,l.depth=n,o.isData3DTexture!==!0&&(o.isArrayTexture=l.depth>1)}let s=this._depthTexture;this.textures.length===0&&s!==null&&s.renderTarget===this&&(s.image.width=t,s.image.height=e,s.image.depth=n),this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let e=0,n=t.textures.length;e<n;e++){this.textures[e]=t.textures[e].clone(),this.textures[e].isRenderTargetTexture=!0,this.textures[e].renderTarget=this;let s=Object.assign({},t.textures[e].image);this.textures[e].source=new Ns(s)}if(this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveColorBuffer=t.resolveColorBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,this.storeMultisampledColorBuffer=t.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=t.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=t.storeMultisampledStencilBuffer,t.depthTexture!==null)if(t.depthTexture.renderTarget===t){let e=t.depthTexture.clone();e.renderTarget=null,this.depthTexture=e}else this.depthTexture=t.depthTexture;else this.depthTexture=null;return this.samples=t.samples,this.multiview=t.multiview,this.useArrayDepthTexture=t.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},ui=class extends to{constructor(t=1,e=1,n={}){super(t,e,n),this.isWebGLRenderTarget=!0}},ga=class extends Ge{constructor(t=null,e=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=ve,this.minFilter=ve,this.wrapR=Ji,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(t){return super.copy(t),this.wrapR=t.wrapR,this}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}};var eo=class extends Ge{constructor(t=null,e=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=ve,this.minFilter=ve,this.wrapR=Ji,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(t){return super.copy(t),this.wrapR=t.wrapR,this}};var _o=class _o{constructor(t,e,n,s,a,r,o,l,h,c,f,d,p,u,y,m){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,s,a,r,o,l,h,c,f,d,p,u,y,m)}set(t,e,n,s,a,r,o,l,h,c,f,d,p,u,y,m){let g=this.elements;return g[0]=t,g[4]=e,g[8]=n,g[12]=s,g[1]=a,g[5]=r,g[9]=o,g[13]=l,g[2]=h,g[6]=c,g[10]=f,g[14]=d,g[3]=p,g[7]=u,g[11]=y,g[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new _o().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),n.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let e=this.elements,n=t.elements,s=1/vs.setFromMatrixColumn(t,0).length(),a=1/vs.setFromMatrixColumn(t,1).length(),r=1/vs.setFromMatrixColumn(t,2).length();return e[0]=n[0]*s,e[1]=n[1]*s,e[2]=n[2]*s,e[3]=0,e[4]=n[4]*a,e[5]=n[5]*a,e[6]=n[6]*a,e[7]=0,e[8]=n[8]*r,e[9]=n[9]*r,e[10]=n[10]*r,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,s=t.y,a=t.z,r=Math.cos(n),o=Math.sin(n),l=Math.cos(s),h=Math.sin(s),c=Math.cos(a),f=Math.sin(a);if(t.order==="XYZ"){let d=r*c,p=r*f,u=o*c,y=o*f;e[0]=l*c,e[4]=-l*f,e[8]=h,e[1]=p+u*h,e[5]=d-y*h,e[9]=-o*l,e[2]=y-d*h,e[6]=u+p*h,e[10]=r*l}else if(t.order==="YXZ"){let d=l*c,p=l*f,u=h*c,y=h*f;e[0]=d+y*o,e[4]=u*o-p,e[8]=r*h,e[1]=r*f,e[5]=r*c,e[9]=-o,e[2]=p*o-u,e[6]=y+d*o,e[10]=r*l}else if(t.order==="ZXY"){let d=l*c,p=l*f,u=h*c,y=h*f;e[0]=d-y*o,e[4]=-r*f,e[8]=u+p*o,e[1]=p+u*o,e[5]=r*c,e[9]=y-d*o,e[2]=-r*h,e[6]=o,e[10]=r*l}else if(t.order==="ZYX"){let d=r*c,p=r*f,u=o*c,y=o*f;e[0]=l*c,e[4]=u*h-p,e[8]=d*h+y,e[1]=l*f,e[5]=y*h+d,e[9]=p*h-u,e[2]=-h,e[6]=o*l,e[10]=r*l}else if(t.order==="YZX"){let d=r*l,p=r*h,u=o*l,y=o*h;e[0]=l*c,e[4]=y-d*f,e[8]=u*f+p,e[1]=f,e[5]=r*c,e[9]=-o*c,e[2]=-h*c,e[6]=p*f+u,e[10]=d-y*f}else if(t.order==="XZY"){let d=r*l,p=r*h,u=o*l,y=o*h;e[0]=l*c,e[4]=-f,e[8]=h*c,e[1]=d*f+y,e[5]=r*c,e[9]=p*f-u,e[2]=u*f-p,e[6]=o*c,e[10]=y*f+d}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(hf,t,cf)}lookAt(t,e,n){let s=this.elements;return li.subVectors(t,e),li.lengthSq()===0&&(li.z=1),li.normalize(),Tn.crossVectors(n,li),Tn.lengthSq()===0&&(Math.abs(n.z)===1?li.x+=1e-4:li.z+=1e-4,li.normalize(),Tn.crossVectors(n,li)),Tn.normalize(),fr.crossVectors(li,Tn),s[0]=Tn.x,s[4]=fr.x,s[8]=li.x,s[1]=Tn.y,s[5]=fr.y,s[9]=li.y,s[2]=Tn.z,s[6]=fr.z,s[10]=li.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,s=e.elements,a=this.elements,r=n[0],o=n[4],l=n[8],h=n[12],c=n[1],f=n[5],d=n[9],p=n[13],u=n[2],y=n[6],m=n[10],g=n[14],M=n[3],E=n[7],b=n[11],w=n[15],v=s[0],x=s[4],T=s[8],C=s[12],R=s[1],N=s[5],z=s[9],L=s[13],H=s[2],W=s[6],K=s[10],G=s[14],j=s[3],X=s[7],Q=s[11],_t=s[15];return a[0]=r*v+o*R+l*H+h*j,a[4]=r*x+o*N+l*W+h*X,a[8]=r*T+o*z+l*K+h*Q,a[12]=r*C+o*L+l*G+h*_t,a[1]=c*v+f*R+d*H+p*j,a[5]=c*x+f*N+d*W+p*X,a[9]=c*T+f*z+d*K+p*Q,a[13]=c*C+f*L+d*G+p*_t,a[2]=u*v+y*R+m*H+g*j,a[6]=u*x+y*N+m*W+g*X,a[10]=u*T+y*z+m*K+g*Q,a[14]=u*C+y*L+m*G+g*_t,a[3]=M*v+E*R+b*H+w*j,a[7]=M*x+E*N+b*W+w*X,a[11]=M*T+E*z+b*K+w*Q,a[15]=M*C+E*L+b*G+w*_t,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],s=t[8],a=t[12],r=t[1],o=t[5],l=t[9],h=t[13],c=t[2],f=t[6],d=t[10],p=t[14],u=t[3],y=t[7],m=t[11],g=t[15],M=l*p-h*d,E=o*p-h*f,b=o*d-l*f,w=r*p-h*c,v=r*d-l*c,x=r*f-o*c;return e*(y*M-m*E+g*b)-n*(u*M-m*w+g*v)+s*(u*E-y*w+g*x)-a*(u*b-y*v+m*x)}determinantAffine(){let t=this.elements,e=t[0],n=t[4],s=t[8],a=t[1],r=t[5],o=t[9],l=t[2],h=t[6],c=t[10];return e*(r*c-o*h)-n*(a*c-o*l)+s*(a*h-r*l)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let s=this.elements;return t.isVector3?(s[12]=t.x,s[13]=t.y,s[14]=t.z):(s[12]=t,s[13]=e,s[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],s=t[2],a=t[3],r=t[4],o=t[5],l=t[6],h=t[7],c=t[8],f=t[9],d=t[10],p=t[11],u=t[12],y=t[13],m=t[14],g=t[15],M=e*o-n*r,E=e*l-s*r,b=e*h-a*r,w=n*l-s*o,v=n*h-a*o,x=s*h-a*l,T=c*y-f*u,C=c*m-d*u,R=c*g-p*u,N=f*m-d*y,z=f*g-p*y,L=d*g-p*m,H=M*L-E*z+b*N+w*R-v*C+x*T;if(H===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let W=1/H;return t[0]=(o*L-l*z+h*N)*W,t[1]=(s*z-n*L-a*N)*W,t[2]=(y*x-m*v+g*w)*W,t[3]=(d*v-f*x-p*w)*W,t[4]=(l*R-r*L-h*C)*W,t[5]=(e*L-s*R+a*C)*W,t[6]=(m*b-u*x-g*E)*W,t[7]=(c*x-d*b+p*E)*W,t[8]=(r*z-o*R+h*T)*W,t[9]=(n*R-e*z-a*T)*W,t[10]=(u*v-y*b+g*M)*W,t[11]=(f*b-c*v-p*M)*W,t[12]=(o*C-r*N-l*T)*W,t[13]=(e*N-n*C+s*T)*W,t[14]=(y*E-u*w-m*M)*W,t[15]=(c*w-f*E+d*M)*W,this}scale(t){let e=this.elements,n=t.x,s=t.y,a=t.z;return e[0]*=n,e[4]*=s,e[8]*=a,e[1]*=n,e[5]*=s,e[9]*=a,e[2]*=n,e[6]*=s,e[10]*=a,e[3]*=n,e[7]*=s,e[11]*=a,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],s=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,s))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),s=Math.sin(e),a=1-n,r=t.x,o=t.y,l=t.z,h=a*r,c=a*o;return this.set(h*r+n,h*o-s*l,h*l+s*o,0,h*o+s*l,c*o+n,c*l-s*r,0,h*l-s*o,c*l+s*r,a*l*l+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,s,a,r){return this.set(1,n,a,0,t,1,r,0,e,s,1,0,0,0,0,1),this}compose(t,e,n){let s=this.elements,a=e._x,r=e._y,o=e._z,l=e._w,h=a+a,c=r+r,f=o+o,d=a*h,p=a*c,u=a*f,y=r*c,m=r*f,g=o*f,M=l*h,E=l*c,b=l*f,w=n.x,v=n.y,x=n.z;return s[0]=(1-(y+g))*w,s[1]=(p+b)*w,s[2]=(u-E)*w,s[3]=0,s[4]=(p-b)*v,s[5]=(1-(d+g))*v,s[6]=(m+M)*v,s[7]=0,s[8]=(u+E)*x,s[9]=(m-M)*x,s[10]=(1-(d+y))*x,s[11]=0,s[12]=t.x,s[13]=t.y,s[14]=t.z,s[15]=1,this}decompose(t,e,n){let s=this.elements;t.x=s[12],t.y=s[13],t.z=s[14];let a=this.determinantAffine();if(a===0)return n.set(1,1,1),e.identity(),this;let r=vs.set(s[0],s[1],s[2]).length(),o=vs.set(s[4],s[5],s[6]).length(),l=vs.set(s[8],s[9],s[10]).length();a<0&&(r=-r),Ni.copy(this);let h=1/r,c=1/o,f=1/l;return Ni.elements[0]*=h,Ni.elements[1]*=h,Ni.elements[2]*=h,Ni.elements[4]*=c,Ni.elements[5]*=c,Ni.elements[6]*=c,Ni.elements[8]*=f,Ni.elements[9]*=f,Ni.elements[10]*=f,e.setFromRotationMatrix(Ni),n.x=r,n.y=o,n.z=l,this}makePerspective(t,e,n,s,a,r,o=vi,l=!1){let h=this.elements,c=2*a/(e-t),f=2*a/(n-s),d=(e+t)/(e-t),p=(n+s)/(n-s),u,y;if(l)u=a/(r-a),y=r*a/(r-a);else if(o===vi)u=-(r+a)/(r-a),y=-2*r*a/(r-a);else if(o===pa)u=-r/(r-a),y=-r*a/(r-a);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return h[0]=c,h[4]=0,h[8]=d,h[12]=0,h[1]=0,h[5]=f,h[9]=p,h[13]=0,h[2]=0,h[6]=0,h[10]=u,h[14]=y,h[3]=0,h[7]=0,h[11]=-1,h[15]=0,this}makeOrthographic(t,e,n,s,a,r,o=vi,l=!1){let h=this.elements,c=2/(e-t),f=2/(n-s),d=-(e+t)/(e-t),p=-(n+s)/(n-s),u,y;if(l)u=1/(r-a),y=r/(r-a);else if(o===vi)u=-2/(r-a),y=-(r+a)/(r-a);else if(o===pa)u=-1/(r-a),y=-a/(r-a);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return h[0]=c,h[4]=0,h[8]=0,h[12]=d,h[1]=0,h[5]=f,h[9]=0,h[13]=p,h[2]=0,h[6]=0,h[10]=u,h[14]=y,h[3]=0,h[7]=0,h[11]=0,h[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let s=0;s<16;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}};_o.prototype.isMatrix4=!0;var ne=_o,vs=new U,Ni=new ne,hf=new U(0,0,0),cf=new U(1,1,1),Tn=new U,fr=new U,li=new U,a0=new ne,r0=new ei,_i=class i{constructor(t=0,e=0,n=0,s=i.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=s}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,s=this._order){return this._x=t,this._y=e,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let s=t.elements,a=s[0],r=s[4],o=s[8],l=s[1],h=s[5],c=s[9],f=s[2],d=s[6],p=s[10];switch(e){case"XYZ":this._y=Math.asin(Zt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-c,p),this._z=Math.atan2(-r,a)):(this._x=Math.atan2(d,h),this._z=0);break;case"YXZ":this._x=Math.asin(-Zt(c,-1,1)),Math.abs(c)<.9999999?(this._y=Math.atan2(o,p),this._z=Math.atan2(l,h)):(this._y=Math.atan2(-f,a),this._z=0);break;case"ZXY":this._x=Math.asin(Zt(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-f,p),this._z=Math.atan2(-r,h)):(this._y=0,this._z=Math.atan2(l,a));break;case"ZYX":this._y=Math.asin(-Zt(f,-1,1)),Math.abs(f)<.9999999?(this._x=Math.atan2(d,p),this._z=Math.atan2(l,a)):(this._x=0,this._z=Math.atan2(-r,h));break;case"YZX":this._z=Math.asin(Zt(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-c,h),this._y=Math.atan2(-f,a)):(this._x=0,this._y=Math.atan2(o,p));break;case"XZY":this._z=Math.asin(-Zt(r,-1,1)),Math.abs(r)<.9999999?(this._x=Math.atan2(d,h),this._y=Math.atan2(o,a)):(this._x=Math.atan2(-c,p),this._y=0);break;default:Ot("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return a0.makeRotationFromQuaternion(t),this.setFromRotationMatrix(a0,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return r0.setFromEuler(this),this.setFromQuaternion(r0,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};_i.DEFAULT_ORDER="XYZ";var ya=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},uf=0,o0=new U,_s=new ei,cn=new ne,pr=new U,oa=new U,df=new U,ff=new ei,l0=new U(1,0,0),h0=new U(0,1,0),c0=new U(0,0,1),u0={type:"added"},pf={type:"removed"},Ms={type:"childadded",child:null},Yl={type:"childremoved",child:null},$l=!0,Zl=!0,tn=class i extends Qi{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:uf++}),this.uuid=qa(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let t=new U,e=new _i,n=new ei,s=new U(1,1,1);function a(){n.setFromEuler(e,!1)}function r(){e.setFromQuaternion(n,void 0,!1)}e._onChange(a),n._onChange(r),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new ne},normalMatrix:{value:new Bt}}),this.matrix=new ne,this.matrixWorld=new ne,this.matrixAutoUpdate=$l,this.matrixWorldAutoUpdate=Zl,this.matrixWorldNeedsUpdate=!1,this.layers=new ya,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return _s.setFromAxisAngle(t,e),this.quaternion.multiply(_s),this}rotateOnWorldAxis(t,e){return _s.setFromAxisAngle(t,e),this.quaternion.premultiply(_s),this}rotateX(t){return this.rotateOnAxis(l0,t)}rotateY(t){return this.rotateOnAxis(h0,t)}rotateZ(t){return this.rotateOnAxis(c0,t)}translateOnAxis(t,e){return o0.copy(t).applyQuaternion(this.quaternion),this.position.add(o0.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(l0,t)}translateY(t){return this.translateOnAxis(h0,t)}translateZ(t){return this.translateOnAxis(c0,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(cn.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?pr.copy(t):pr.set(t,e,n);let s=this.parent;this.updateWorldMatrix(!0,!1),oa.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?cn.lookAt(oa,pr,this.up):cn.lookAt(pr,oa,this.up),this.quaternion.setFromRotationMatrix(cn),s&&(cn.extractRotation(s.matrixWorld),_s.setFromRotationMatrix(cn),this.quaternion.premultiply(_s.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(Ut("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(u0),Ms.child=t,this.dispatchEvent(Ms),Ms.child=null):Ut("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(pf),Yl.child=t,this.dispatchEvent(Yl),Yl.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),cn.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),cn.multiply(t.parent.matrixWorld)),t.applyMatrix4(cn),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(u0),Ms.child=t,this.dispatchEvent(Ms),Ms.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,s=this.children.length;n<s;n++){let r=this.children[n].getObjectByProperty(t,e);if(r!==void 0)return r}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let s=this.children;for(let a=0,r=s.length;a<r;a++)s[a].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(oa,t,df),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(oa,ff,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let e=t.x,n=t.y,s=t.z,a=this.matrix.elements;a[12]+=e-a[0]*e-a[4]*n-a[8]*s,a[13]+=n-a[1]*e-a[5]*n-a[9]*s,a[14]+=s-a[2]*e-a[6]*n-a[10]*s}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e,n=!1){let s=this.parent;if(t===!0&&s!==null&&s.updateWorldMatrix(!0,!1)===!0&&(n=!0),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),e===!0){let a=this.children;for(let r=0,o=a.length;r<o;r++)a[r].updateWorldMatrix(!1,!0,n)}return n}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,s.name=this.name,s.castShadow=this.castShadow,s.receiveShadow=this.receiveShadow,s.visible=this.visible,s.frustumCulled=this.frustumCulled,s.renderOrder=this.renderOrder,s.static=this.static,s.matrixAutoUpdate=this.matrixAutoUpdate,s.matrixWorldAutoUpdate=this.matrixWorldAutoUpdate,Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.pivot!==null&&(s.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(s.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(s.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isMesh&&(s.count=this.count),this.isInstancedMesh&&(s.type="InstancedMesh",s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON()),this.morphTexture!==null&&(s.morphTexture=this.morphTexture.toJSON(t))),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(o=>({...o})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(t),s.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function a(o,l){return o[l.uuid]===void 0&&(o[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=a(t.geometries,this.geometry);let o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){let l=o.shapes;if(Array.isArray(l))for(let h=0,c=l.length;h<c;h++){let f=l[h];a(t.shapes,f)}else a(t.shapes,l)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(a(t.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let o=[];for(let l=0,h=this.material.length;l<h;l++)o.push(a(t.materials,this.material[l]));s.material=o}else s.material=a(t.materials,this.material);if(this.children.length>0){s.children=[];for(let o=0;o<this.children.length;o++)s.children.push(this.children[o].toJSON(t).object)}if(this.animations.length>0){s.animations=[];for(let o=0;o<this.animations.length;o++){let l=this.animations[o];s.animations.push(a(t.animations,l))}}if(e){let o=r(t.geometries),l=r(t.materials),h=r(t.textures),c=r(t.images),f=r(t.shapes),d=r(t.skeletons),p=r(t.animations),u=r(t.nodes);o.length>0&&(n.geometries=o),l.length>0&&(n.materials=l),h.length>0&&(n.textures=h),c.length>0&&(n.images=c),f.length>0&&(n.shapes=f),d.length>0&&(n.skeletons=d),p.length>0&&(n.animations=p),u.length>0&&(n.nodes=u)}return n.object=s,n;function r(o){let l=[];for(let h in o){let c=o[h];delete c.metadata,l.push(c)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let s=t.children[n];this.add(s.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}static get DEFAULT_MATRIX_AUTO_UPDATE(){return Ki('Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.'),$l}static set DEFAULT_MATRIX_AUTO_UPDATE(t){Ki('Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.'),$l=t}static get DEFAULT_MATRIX_WORLD_AUTO_UPDATE(){return Ki('Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.'),Zl}static set DEFAULT_MATRIX_WORLD_AUTO_UPDATE(t){Ki('Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.'),Zl=t}};tn.DEFAULT_UP=new U(0,1,0);var jn=class extends tn{constructor(){super(),this.isGroup=!0,this.type="Group"}},mf={type:"move"},Us=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new jn,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new jn,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new U,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new U),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new jn,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new U,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new U,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){let e=this._hand;if(e)for(let n of t.hand.values())this._getHandJoint(e,n)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,n){let s=null,a=null,r=null,o=this._targetRay,l=this._grip,h=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(h&&t.hand){r=!0;for(let y of t.hand.values()){let m=e.getJointPose(y,n),g=this._getHandJoint(h,y);m!==null&&(g.matrix.fromArray(m.transform.matrix),g.matrix.decompose(g.position,g.quaternion,g.scale),g.matrixWorldNeedsUpdate=!0,g.jointRadius=m.radius),g.visible=m!==null}let c=h.joints["index-finger-tip"],f=h.joints["thumb-tip"],d=c.position.distanceTo(f.position),p=.02,u=.005;h.inputState.pinching&&d>p+u?(h.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!h.inputState.pinching&&d<=p-u&&(h.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else l!==null&&t.gripSpace&&(a=e.getPose(t.gripSpace,n),a!==null&&(l.matrix.fromArray(a.transform.matrix),l.matrix.decompose(l.position,l.quaternion,l.scale),l.matrixWorldNeedsUpdate=!0,a.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(a.linearVelocity)):l.hasLinearVelocity=!1,a.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(a.angularVelocity)):l.hasAngularVelocity=!1,l.eventsEnabled&&l.dispatchEvent({type:"gripUpdated",data:t,target:this})));o!==null&&(s=e.getPose(t.targetRaySpace,n),s===null&&a!==null&&(s=a),s!==null&&(o.matrix.fromArray(s.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,s.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(s.linearVelocity)):o.hasLinearVelocity=!1,s.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(s.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(mf)))}return o!==null&&(o.visible=s!==null),l!==null&&(l.visible=a!==null),h!==null&&(h.visible=r!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){let n=new jn;n.matrixAutoUpdate=!1,n.visible=!1,t.joints[e.jointName]=n,t.add(n)}return t.joints[e.jointName]}},uu={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Ui={h:0,s:0,l:0},Yn={h:0,s:0,l:0};function Jl(i,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?i+(t-i)*6*e:e<1/2?t:e<2/3?i+(t-i)*6*(2/3-e):i}var zt=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let s=t;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=ci){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,jt.colorSpaceToWorking(this,e),this}setRGB(t,e,n,s=jt.workingColorSpace){return this.r=t,this.g=e,this.b=n,jt.colorSpaceToWorking(this,s),this}setHSL(t,e,n,s=jt.workingColorSpace){if(t=nf(t,1),e=Zt(e,0,1),n=Zt(n,0,1),e===0)this.r=this.g=this.b=n;else{let a=n<=.5?n*(1+e):n+e-n*e,r=2*n-a;this.r=Jl(r,a,t+1/3),this.g=Jl(r,a,t),this.b=Jl(r,a,t-1/3)}return jt.colorSpaceToWorking(this,s),this}setStyle(t,e=ci){function n(a){a!==void 0&&parseFloat(a)<1&&Ot("Color: Alpha component of "+t+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(t)){let a,r=s[1],o=s[2];switch(r){case"rgb":case"rgba":if(a=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(a[4]),this.setRGB(Math.min(255,parseInt(a[1],10))/255,Math.min(255,parseInt(a[2],10))/255,Math.min(255,parseInt(a[3],10))/255,e);if(a=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(a[4]),this.setRGB(Math.min(100,parseFloat(a[1]))/100,Math.min(100,parseFloat(a[2]))/100,Math.min(100,parseFloat(a[3]))/100,e);break;case"hsl":case"hsla":if(a=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(a[4]),this.setHSL(parseFloat(a[1])/360,parseFloat(a[2])/100,parseFloat(a[3])/100,e);break;default:Ot("Color: Unknown color model "+t)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(t)){let a=s[1],r=a.length;if(r===3)return this.setRGB(parseInt(a.charAt(0),16)/15,parseInt(a.charAt(1),16)/15,parseInt(a.charAt(2),16)/15,e);if(r===6)return this.setHex(parseInt(a,16),e);Ot("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=ci){let n=uu[t.toLowerCase()];return n!==void 0?this.setHex(n,e):Ot("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=mn(t.r),this.g=mn(t.g),this.b=mn(t.b),this}copyLinearToSRGB(t){return this.r=ks(t.r),this.g=ks(t.g),this.b=ks(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=ci){return jt.workingToColorSpace(Ze.copy(this),t),Math.round(Zt(Ze.r*255,0,255))*65536+Math.round(Zt(Ze.g*255,0,255))*256+Math.round(Zt(Ze.b*255,0,255))}getHexString(t=ci){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=jt.workingColorSpace){jt.workingToColorSpace(Ze.copy(this),e);let n=Ze.r,s=Ze.g,a=Ze.b,r=Math.max(n,s,a),o=Math.min(n,s,a),l,h,c=(o+r)/2;if(o===r)l=0,h=0;else{let f=r-o;switch(h=c<=.5?f/(r+o):f/(2-r-o),r){case n:l=(s-a)/f+(s<a?6:0);break;case s:l=(a-n)/f+2;break;case a:l=(n-s)/f+4;break}l/=6}return t.h=l,t.s=h,t.l=c,t}getRGB(t,e=jt.workingColorSpace){return jt.workingToColorSpace(Ze.copy(this),e),t.r=Ze.r,t.g=Ze.g,t.b=Ze.b,t}getStyle(t=ci){jt.workingToColorSpace(Ze.copy(this),t);let e=Ze.r,n=Ze.g,s=Ze.b;return t!==ci?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(t,e,n){return this.getHSL(Ui),this.setHSL(Ui.h+t,Ui.s+e,Ui.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(Ui),t.getHSL(Yn),Ui.s===0&&(Ui.h=Yn.h),Yn.s===0&&(Yn.h=Ui.h);let n=Gl(Ui.h,Yn.h,e),s=Gl(Ui.s,Yn.s,e),a=Gl(Ui.l,Yn.l,e);return this.setHSL(n,s,a),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,s=this.b,a=t.elements;return this.r=a[0]*e+a[3]*n+a[6]*s,this.g=a[1]*e+a[4]*n+a[7]*s,this.b=a[2]*e+a[5]*n+a[8]*s,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Ze=new zt;zt.NAMES=uu;var xa=class extends tn{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new _i,this.environmentIntensity=1,this.environmentRotation=new _i,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),this.background=t.background!==null?t.background.clone():null,this.environment=t.environment!==null?t.environment.clone():null,this.fog=t.fog!==null?t.fog.clone():null,this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),this.overrideMaterial=t.overrideMaterial!==null?t.overrideMaterial.clone():null,this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){let e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),e.object.backgroundBlurriness=this.backgroundBlurriness,e.object.backgroundIntensity=this.backgroundIntensity,e.object.backgroundRotation=this.backgroundRotation.toArray(),e.object.environmentIntensity=this.environmentIntensity,e.object.environmentRotation=this.environmentRotation.toArray(),e}},Oi=new U,un=new U,Kl=new U,dn=new U,ws=new U,Ss=new U,d0=new U,jl=new U,Ql=new U,th=new U,eh=new se,ih=new se,nh=new se,ba=class i{constructor(t=new U,e=new U,n=new U){this.a=t,this.b=e,this.c=n}static getNormal(t,e,n,s){s.subVectors(n,e),Oi.subVectors(t,e),s.cross(Oi);let a=s.lengthSq();return a>0?s.multiplyScalar(1/Math.sqrt(a)):s.set(0,0,0)}static getBarycoord(t,e,n,s,a){Oi.subVectors(s,e),un.subVectors(n,e),Kl.subVectors(t,e);let r=Oi.dot(Oi),o=Oi.dot(un),l=Oi.dot(Kl),h=un.dot(un),c=un.dot(Kl),f=r*h-o*o;if(f===0)return a.set(0,0,0),null;let d=1/f,p=(h*l-o*c)*d,u=(r*c-o*l)*d;return a.set(1-p-u,u,p)}static containsPoint(t,e,n,s){return this.getBarycoord(t,e,n,s,dn)===null?!1:dn.x>=0&&dn.y>=0&&dn.x+dn.y<=1}static getInterpolation(t,e,n,s,a,r,o,l){return this.getBarycoord(t,e,n,s,dn)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(a,dn.x),l.addScaledVector(r,dn.y),l.addScaledVector(o,dn.z),l)}static getInterpolatedAttribute(t,e,n,s,a,r){return eh.setScalar(0),ih.setScalar(0),nh.setScalar(0),eh.fromBufferAttribute(t,e),ih.fromBufferAttribute(t,n),nh.fromBufferAttribute(t,s),r.setScalar(0),r.addScaledVector(eh,a.x),r.addScaledVector(ih,a.y),r.addScaledVector(nh,a.z),r}static isFrontFacing(t,e,n,s){return Oi.subVectors(n,e),un.subVectors(t,e),Oi.cross(un).dot(s)<0}set(t,e,n){return this.a.copy(t),this.b.copy(e),this.c.copy(n),this}setFromPointsAndIndices(t,e,n,s){return this.a.copy(t[e]),this.b.copy(t[n]),this.c.copy(t[s]),this}setFromAttributeAndIndices(t,e,n,s){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,n),this.c.fromBufferAttribute(t,s),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return Oi.subVectors(this.c,this.b),un.subVectors(this.a,this.b),Oi.cross(un).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return i.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return i.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,n,s,a){return i.getInterpolation(t,this.a,this.b,this.c,e,n,s,a)}containsPoint(t){return i.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return i.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let n=this.a,s=this.b,a=this.c,r,o;ws.subVectors(s,n),Ss.subVectors(a,n),jl.subVectors(t,n);let l=ws.dot(jl),h=Ss.dot(jl);if(l<=0&&h<=0)return e.copy(n);Ql.subVectors(t,s);let c=ws.dot(Ql),f=Ss.dot(Ql);if(c>=0&&f<=c)return e.copy(s);let d=l*f-c*h;if(d<=0&&l>=0&&c<=0&&l-c>0)return r=l/(l-c),e.copy(n).addScaledVector(ws,r);th.subVectors(t,a);let p=ws.dot(th),u=Ss.dot(th);if(u>=0&&p<=u)return e.copy(a);let y=p*h-l*u;if(y<=0&&h>=0&&u<=0)return o=h/(h-u),e.copy(n).addScaledVector(Ss,o);let m=c*u-p*f;if(m<=0&&f-c>=0&&p-u>=0)return d0.subVectors(a,s),o=(f-c)/(f-c+(p-u)),e.copy(s).addScaledVector(d0,o);let g=1/(m+y+d);return r=y*g,o=d*g,e.copy(n).addScaledVector(ws,r).addScaledVector(Ss,o)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},In=class{constructor(t=new U(1/0,1/0,1/0),e=new U(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(Fi.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(Fi.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=Fi.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let a=n.getAttribute("position");if(e===!0&&a!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let r=0,o=a.count;r<o;r++)t.isMesh===!0?t.getVertexPosition(r,Fi):Fi.fromBufferAttribute(a,r),Fi.applyMatrix4(t.matrixWorld),this.expandByPoint(Fi);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),mr.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),mr.copy(n.boundingBox)),mr.applyMatrix4(t.matrixWorld),this.union(mr)}let s=t.children;for(let a=0,r=s.length;a<r;a++)this.expandByObject(s[a],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return t.isEmpty()?!1:(this.clampPoint(t.center,Fi),Fi.distanceToSquared(t.center)<=t.radius*t.radius)}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty()||(this.getCenter(la),gr.subVectors(this.max,la),Ts.subVectors(t.a,la),Es.subVectors(t.b,la),As.subVectors(t.c,la),!sh(gf,Ts,Es,As,gr)))return!1;En.subVectors(Es,Ts),An.subVectors(As,Es),$n.subVectors(Ts,As);let e=[0,-En.z,En.y,0,-An.z,An.y,0,-$n.z,$n.y,En.z,0,-En.x,An.z,0,-An.x,$n.z,0,-$n.x,-En.y,En.x,0,-An.y,An.x,0,-$n.y,$n.x,0];return sh(e,Ts,Es,As,gr)?(yr.crossVectors(En,An),e=[yr.x,yr.y,yr.z],sh(e,Ts,Es,As,gr)):!1}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,Fi).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(Fi).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(fn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),fn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),fn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),fn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),fn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),fn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),fn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),fn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(fn),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},fn=[new U,new U,new U,new U,new U,new U,new U,new U],Fi=new U,mr=new In,Ts=new U,Es=new U,As=new U,En=new U,An=new U,$n=new U,la=new U,gr=new U,yr=new U,Zn=new U,gf=[1,0,0,0,1,0,0,0,1];function sh(i,t,e,n,s){for(let a=0,r=i.length-3;a<=r;a+=3){Zn.fromArray(i,a);let o=s.x*Math.abs(Zn.x)+s.y*Math.abs(Zn.y)+s.z*Math.abs(Zn.z),l=t.dot(Zn),h=e.dot(Zn),c=n.dot(Zn);if(Math.max(-Math.max(l,h,c),Math.min(l,h,c))>o)return!1}return!0}var Ee=new U,xr=new Jt,yf=0,Se=class extends Qi{constructor(t,e,n=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:yf++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=ru,this.updateRanges=[],this.gpuType=Ei,this.version=0,this._normalizationScale=t!==void 0?$h(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let s=0,a=this.itemSize;s<a;s++)this.array[t+s]=e.array[n+s];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)xr.fromBufferAttribute(this,e),xr.applyMatrix3(t),this.setXY(e,xr.x,xr.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)Ee.fromBufferAttribute(this,e),Ee.applyMatrix3(t),this.setXYZ(e,Ee.x,Ee.y,Ee.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)Ee.fromBufferAttribute(this,e),Ee.applyMatrix4(t),this.setXYZ(e,Ee.x,Ee.y,Ee.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)Ee.fromBufferAttribute(this,e),Ee.applyNormalMatrix(t),this.setXYZ(e,Ee.x,Ee.y,Ee.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)Ee.fromBufferAttribute(this,e),Ee.transformDirection(t),this.setXYZ(e,Ee.x,Ee.y,Ee.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=this._denormalize(n)),n}setComponent(t,e,n){return this.normalized&&(n=this._normalize(n)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,s){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),s=this._normalize(s)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this}setXYZW(t,e,n,s,a){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),s=this._normalize(s),a=this._normalize(a)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this.array[t+3]=a,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):sf(t,this.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):af(t,this.array)}};var va=class extends Se{constructor(t,e,n){super(new Uint16Array(t),e,n)}};var _a=class extends Se{constructor(t,e,n){super(new Uint32Array(t),e,n)}};var ti=class extends Se{constructor(t,e,n){super(new Float32Array(t),e,n)}},xf=new In,ha=new U,ah=new U,Os=class{constructor(t=new U,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):xf.setFromPoints(t).getCenter(n);let s=0;for(let a=0,r=t.length;a<r;a++)s=Math.max(s,n.distanceToSquared(t[a]));return this.radius=Math.sqrt(s),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return this.radius>=0&&t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){if(this.isEmpty()||t.isEmpty())return!1;let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;ha.subVectors(t,this.center);let e=ha.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),s=(n-this.radius)*.5;this.center.addScaledVector(ha,s/n),this.radius+=s}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(ah.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(ha.copy(t.center).add(ah)),this.expandByPoint(ha.copy(t.center).sub(ah))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},bf=0,bi=new ne,rh=new tn,Rs=new U,hi=new In,ca=new In,$i=new U,br=new U,vr=new U,ii=class i extends Qi{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:bf++}),this.uuid=qa(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(Qd(t)?_a:va)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let a=new Bt().getNormalMatrix(t);n.applyNormalMatrix(a),n.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(t),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return bi.makeRotationFromQuaternion(t),this.applyMatrix4(bi),this}rotateX(t){return bi.makeRotationX(t),this.applyMatrix4(bi),this}rotateY(t){return bi.makeRotationY(t),this.applyMatrix4(bi),this}rotateZ(t){return bi.makeRotationZ(t),this.applyMatrix4(bi),this}translate(t,e,n){return bi.makeTranslation(t,e,n),this.applyMatrix4(bi),this}scale(t,e,n){return bi.makeScale(t,e,n),this.applyMatrix4(bi),this}lookAt(t){return rh.lookAt(t),rh.updateMatrix(),this.applyMatrix4(rh.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Rs).negate(),this.translate(Rs.x,Rs.y,Rs.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let n=[];for(let s=0,a=t.length;s<a;s++){let r=t[s];n.push(r.x,r.y,r.z||0)}this.setAttribute("position",new ti(n,3))}else{let n=Math.min(t.length,e.count);for(let s=0;s<n;s++){let a=t[s];e.setXYZ(s,a.x,a.y,a.z||0)}t.length>e.count&&Ot("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new In);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){Ut("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new U(-1/0,-1/0,-1/0),new U(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,s=e.length;n<s;n++){let a=e[n];hi.setFromBufferAttribute(a),this.morphTargetsRelative?(br.addVectors(this.boundingBox.min,hi.min),vr.addVectors(this.boundingBox.max,hi.max),this.boundingBox.expandByPoint(br),this.boundingBox.expandByPoint(vr)):(this.boundingBox.expandByPoint(hi.min),this.boundingBox.expandByPoint(hi.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&Ut('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Os);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){Ut("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new U,1/0);return}if(t){let n=this.boundingSphere.center;if(hi.setFromBufferAttribute(t),e)for(let a=0,r=e.length;a<r;a++){let o=e[a];ca.setFromBufferAttribute(o),this.morphTargetsRelative?(br.addVectors(hi.min,ca.min),vr.addVectors(hi.max,ca.max),hi.expandByPoint(br),hi.expandByPoint(vr)):(hi.expandByPoint(ca.min),hi.expandByPoint(ca.max))}hi.getCenter(n);let s=0;for(let a=0,r=t.count;a<r;a++)$i.fromBufferAttribute(t,a),s=Math.max(s,n.distanceToSquared($i));if(e)for(let a=0,r=e.length;a<r;a++){let o=e[a],l=this.morphTargetsRelative;for(let h=0,c=o.count;h<c;h++)$i.fromBufferAttribute(o,h),l&&(Rs.fromBufferAttribute(t,h),$i.add(Rs)),s=Math.max(s,n.distanceToSquared($i))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&Ut('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){Ut("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,s=e.normal,a=e.uv,r=this.getAttribute("tangent");(r===void 0||r.count!==n.count)&&(r=new Se(new Float32Array(4*n.count),4),this.setAttribute("tangent",r));let o=[],l=[],h=new Uint8Array(n.count);for(let C=0;C<n.count;C++)o[C]=new U,l[C]=new U;let c=new U,f=new U,d=new U,p=new Jt,u=new Jt,y=new Jt,m=new U,g=new U;function M(C,R,N){h[C]=h[R]=h[N]=1,c.fromBufferAttribute(n,C),f.fromBufferAttribute(n,R),d.fromBufferAttribute(n,N),p.fromBufferAttribute(a,C),u.fromBufferAttribute(a,R),y.fromBufferAttribute(a,N),f.sub(c),d.sub(c),u.sub(p),y.sub(p);let z=1/(u.x*y.y-y.x*u.y);isFinite(z)&&(m.copy(f).multiplyScalar(y.y).addScaledVector(d,-u.y).multiplyScalar(z),g.copy(d).multiplyScalar(u.x).addScaledVector(f,-y.x).multiplyScalar(z),o[C].add(m),o[R].add(m),o[N].add(m),l[C].add(g),l[R].add(g),l[N].add(g))}let E=this.groups;E.length===0&&(E=[{start:0,count:t.count}]);for(let C=0,R=E.length;C<R;++C){let N=E[C],z=N.start,L=N.count;for(let H=z,W=Math.min(t.count,z+L);H<W;H+=3)M(t.getX(H+0),t.getX(H+1),t.getX(H+2))}let b=new U,w=new U,v=new U,x=new U;function T(C){v.fromBufferAttribute(s,C),x.copy(v);let R=o[C];b.copy(R),b.sub(v.multiplyScalar(v.dot(R))).normalize(),b.lengthSq()===0&&(Math.abs(x.x)<.9?b.set(1,0,0):b.set(0,1,0),b.crossVectors(x,b).normalize()),w.crossVectors(x,R);let z=w.dot(l[C])<0?-1:1;r.setXYZW(C,b.x,b.y,b.z,z)}for(let C=0,R=n.count;C<R;++C)h[C]&&T(C);this._transformed=!0}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==e.count)n=new Se(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let d=0,p=n.count;d<p;d++)n.setXYZ(d,0,0,0);let s=new U,a=new U,r=new U,o=new U,l=new U,h=new U,c=new U,f=new U;if(t)for(let d=0,p=t.count;d<p;d+=3){let u=t.getX(d+0),y=t.getX(d+1),m=t.getX(d+2);s.fromBufferAttribute(e,u),a.fromBufferAttribute(e,y),r.fromBufferAttribute(e,m),c.subVectors(r,a),f.subVectors(s,a),c.cross(f),o.fromBufferAttribute(n,u),l.fromBufferAttribute(n,y),h.fromBufferAttribute(n,m),o.add(c),l.add(c),h.add(c),n.setXYZ(u,o.x,o.y,o.z),n.setXYZ(y,l.x,l.y,l.z),n.setXYZ(m,h.x,h.y,h.z)}else for(let d=0,p=e.count;d<p;d+=3)s.fromBufferAttribute(e,d+0),a.fromBufferAttribute(e,d+1),r.fromBufferAttribute(e,d+2),c.subVectors(r,a),f.subVectors(s,a),c.cross(f),n.setXYZ(d+0,c.x,c.y,c.z),n.setXYZ(d+1,c.x,c.y,c.z),n.setXYZ(d+2,c.x,c.y,c.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)$i.fromBufferAttribute(t,e),$i.normalize(),t.setXYZ(e,$i.x,$i.y,$i.z)}toNonIndexed(){function t(o,l){let h=o.array,c=o.itemSize,f=o.normalized,d=new h.constructor(l.length*c),p=0,u=0;for(let y=0,m=l.length;y<m;y++){o.isInterleavedBufferAttribute?p=l[y]*o.data.stride+o.offset:p=l[y]*c;for(let g=0;g<c;g++)d[u++]=h[p++]}return new Se(d,c,f)}if(this.index===null)return Ot("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new i,n=this.index.array,s=this.attributes;for(let o in s){let l=s[o],h=t(l,n);e.setAttribute(o,h)}let a=this.morphAttributes;for(let o in a){let l=[],h=a[o];for(let c=0,f=h.length;c<f;c++){let d=h[c],p=t(d,n);l.push(p)}e.morphAttributes[o]=l}e.morphTargetsRelative=this.morphTargetsRelative;let r=this.groups;for(let o=0,l=r.length;o<l;o++){let h=r[o];e.addGroup(h.start,h.count,h.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let h in l)l[h]!==void 0&&(t[h]=l[h]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let l in n){let h=n[l];t.data.attributes[l]=h.toJSON(t.data)}let s={},a=!1;for(let l in this.morphAttributes){let h=this.morphAttributes[l],c=[];for(let f=0,d=h.length;f<d;f++){let p=h[f];c.push(p.toJSON(t.data))}c.length>0&&(s[l]=c,a=!0)}a&&(t.data.morphAttributes=s,t.data.morphTargetsRelative=this.morphTargetsRelative);let r=this.groups;r.length>0&&(t.data.groups=JSON.parse(JSON.stringify(r)));let o=this.boundingSphere;return o!==null&&(t.data.boundingSphere=o.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone());let s=t.attributes;for(let h in s){let c=s[h];this.setAttribute(h,c.clone(e))}let a=t.morphAttributes;for(let h in a){let c=[],f=a[h];for(let d=0,p=f.length;d<p;d++)c.push(f[d].clone(e));this.morphAttributes[h]=c}this.morphTargetsRelative=t.morphTargetsRelative;let r=t.groups;for(let h=0,c=r.length;h<c;h++){let f=r[h];this.addGroup(f.start,f.count,f.materialIndex)}let o=t.boundingBox;o!==null&&(this.boundingBox=o.clone());let l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var oh=new U,vf=new U,_f=new Bt,Bi=class{constructor(t=new U(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,s){return this.normal.set(t,e,n),this.constant=s,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){let s=oh.subVectors(n,e).cross(vf.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(s,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e,n=!0){let s=t.delta(oh),a=this.normal.dot(s);if(a===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let r=-(t.start.dot(this.normal)+this.constant)/a;return n===!0&&(r<0||r>1)?null:e.copy(t.start).addScaledVector(s,r)}intersectsLine(t){let e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let n=e||_f.getNormalMatrix(t),s=this.coplanarPoint(oh).applyMatrix4(t),a=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(a),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(t){return this.normal.fromArray(t.normal),this.constant=t.constant,this}},Mf=0,ts=class extends Qi{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Mf++}),this.uuid=qa(),this.name="",this.type="Material",this.blending=Gs,this.side=Dn,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Th,this.blendDst=Vs,this.blendEquation=rs,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new zt(0,0,0),this.blendAlpha=0,this.depthFunc=Ds,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=tu,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Hr,this.stencilZFail=Hr,this.stencilZPass=Hr,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let n=t[e];if(n===void 0){Ot(`Material: parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){Ot(`Material: '${e}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector2&&n&&n.isVector2||s&&s.isEuler&&n&&n.isEuler||s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(t).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(t).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(t).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(a=>a.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(a){let r=[];for(let o in a){let l=a[o];delete l.metadata,r.push(l)}return r}if(e){let a=s(t.textures),r=s(t.images);a.length>0&&(n.textures=a),r.length>0&&(n.images=r)}return n}fromJSON(t,e){if(t.uuid!==void 0&&(this.uuid=t.uuid),t.name!==void 0&&(this.name=t.name),t.color!==void 0&&this.color!==void 0&&this.color.setHex(t.color),t.roughness!==void 0&&(this.roughness=t.roughness),t.metalness!==void 0&&(this.metalness=t.metalness),t.sheen!==void 0&&(this.sheen=t.sheen),t.sheenColor!==void 0&&(this.sheenColor=new zt().setHex(t.sheenColor)),t.sheenRoughness!==void 0&&(this.sheenRoughness=t.sheenRoughness),t.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(t.emissive),t.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(t.specular),t.specularIntensity!==void 0&&(this.specularIntensity=t.specularIntensity),t.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(t.specularColor),t.shininess!==void 0&&(this.shininess=t.shininess),t.clearcoat!==void 0&&(this.clearcoat=t.clearcoat),t.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=t.clearcoatRoughness),t.diffuseRoughness!==void 0&&(this.diffuseRoughness=t.diffuseRoughness),t.dispersion!==void 0&&(this.dispersion=t.dispersion),t.retroreflectivity!==void 0&&(this.retroreflectivity=t.retroreflectivity),t.iridescence!==void 0&&(this.iridescence=t.iridescence),t.iridescenceIOR!==void 0&&(this.iridescenceIOR=t.iridescenceIOR),t.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessMinimum),t.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=t.iridescenceThicknessMaximum),t.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=t.iridescenceThicknessRange[1]),t.transmission!==void 0&&(this.transmission=t.transmission),t.thickness!==void 0&&(this.thickness=t.thickness),t.attenuationDistance!==void 0&&(this.attenuationDistance=t.attenuationDistance===null?1/0:t.attenuationDistance),t.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(t.attenuationColor),t.anisotropy!==void 0&&(this.anisotropy=t.anisotropy),t.anisotropyRotation!==void 0&&(this.anisotropyRotation=t.anisotropyRotation),t.fog!==void 0&&(this.fog=t.fog),t.flatShading!==void 0&&(this.flatShading=t.flatShading),t.blending!==void 0&&(this.blending=t.blending),t.combine!==void 0&&(this.combine=t.combine),t.side!==void 0&&(this.side=t.side),t.shadowSide!==void 0&&(this.shadowSide=t.shadowSide),t.opacity!==void 0&&(this.opacity=t.opacity),t.transparent!==void 0&&(this.transparent=t.transparent),t.alphaTest!==void 0&&(this.alphaTest=t.alphaTest),t.alphaHash!==void 0&&(this.alphaHash=t.alphaHash),t.depthFunc!==void 0&&(this.depthFunc=t.depthFunc),t.depthTest!==void 0&&(this.depthTest=t.depthTest),t.depthWrite!==void 0&&(this.depthWrite=t.depthWrite),t.colorWrite!==void 0&&(this.colorWrite=t.colorWrite),t.clippingPlanes!==void 0&&(this.clippingPlanes=t.clippingPlanes.map(n=>new Bi().fromJSON(n))),t.clipIntersection!==void 0&&(this.clipIntersection=t.clipIntersection),t.clipShadows!==void 0&&(this.clipShadows=t.clipShadows),t.depthPacking!==void 0&&(this.depthPacking=t.depthPacking),t.blendSrc!==void 0&&(this.blendSrc=t.blendSrc),t.blendDst!==void 0&&(this.blendDst=t.blendDst),t.blendEquation!==void 0&&(this.blendEquation=t.blendEquation),t.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=t.blendSrcAlpha),t.blendDstAlpha!==void 0&&(this.blendDstAlpha=t.blendDstAlpha),t.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=t.blendEquationAlpha),t.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(t.blendColor),t.blendAlpha!==void 0&&(this.blendAlpha=t.blendAlpha),t.stencilWriteMask!==void 0&&(this.stencilWriteMask=t.stencilWriteMask),t.stencilFunc!==void 0&&(this.stencilFunc=t.stencilFunc),t.stencilRef!==void 0&&(this.stencilRef=t.stencilRef),t.stencilFuncMask!==void 0&&(this.stencilFuncMask=t.stencilFuncMask),t.stencilFail!==void 0&&(this.stencilFail=t.stencilFail),t.stencilZFail!==void 0&&(this.stencilZFail=t.stencilZFail),t.stencilZPass!==void 0&&(this.stencilZPass=t.stencilZPass),t.stencilWrite!==void 0&&(this.stencilWrite=t.stencilWrite),t.wireframe!==void 0&&(this.wireframe=t.wireframe),t.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=t.wireframeLinewidth),t.wireframeLinecap!==void 0&&(this.wireframeLinecap=t.wireframeLinecap),t.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=t.wireframeLinejoin),t.rotation!==void 0&&(this.rotation=t.rotation),t.linewidth!==void 0&&(this.linewidth=t.linewidth),t.linecap!==void 0&&(this.linecap=t.linecap),t.linejoin!==void 0&&(this.linejoin=t.linejoin),t.dashSize!==void 0&&(this.dashSize=t.dashSize),t.gapSize!==void 0&&(this.gapSize=t.gapSize),t.scale!==void 0&&(this.scale=t.scale),t.polygonOffset!==void 0&&(this.polygonOffset=t.polygonOffset),t.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=t.polygonOffsetFactor),t.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=t.polygonOffsetUnits),t.dithering!==void 0&&(this.dithering=t.dithering),t.alphaToCoverage!==void 0&&(this.alphaToCoverage=t.alphaToCoverage),t.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=t.premultipliedAlpha),t.forceSinglePass!==void 0&&(this.forceSinglePass=t.forceSinglePass),t.allowOverride!==void 0&&(this.allowOverride=t.allowOverride),t.visible!==void 0&&(this.visible=t.visible),t.toneMapped!==void 0&&(this.toneMapped=t.toneMapped),t.userData!==void 0&&(this.userData=t.userData),t.vertexColors!==void 0&&(typeof t.vertexColors=="number"?this.vertexColors=t.vertexColors>0:this.vertexColors=t.vertexColors),t.size!==void 0&&(this.size=t.size),t.sizeAttenuation!==void 0&&(this.sizeAttenuation=t.sizeAttenuation),t.map!==void 0&&(this.map=e[t.map]||null),t.matcap!==void 0&&(this.matcap=e[t.matcap]||null),t.alphaMap!==void 0&&(this.alphaMap=e[t.alphaMap]||null),t.bumpMap!==void 0&&(this.bumpMap=e[t.bumpMap]||null),t.bumpScale!==void 0&&(this.bumpScale=t.bumpScale),t.normalMap!==void 0&&(this.normalMap=e[t.normalMap]||null),t.normalMapType!==void 0&&(this.normalMapType=t.normalMapType),t.normalScale!==void 0){let n=t.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new Jt().fromArray(n)}return t.displacementMap!==void 0&&(this.displacementMap=e[t.displacementMap]||null),t.displacementScale!==void 0&&(this.displacementScale=t.displacementScale),t.displacementBias!==void 0&&(this.displacementBias=t.displacementBias),t.roughnessMap!==void 0&&(this.roughnessMap=e[t.roughnessMap]||null),t.metalnessMap!==void 0&&(this.metalnessMap=e[t.metalnessMap]||null),t.emissiveMap!==void 0&&(this.emissiveMap=e[t.emissiveMap]||null),t.emissiveIntensity!==void 0&&(this.emissiveIntensity=t.emissiveIntensity),t.specularMap!==void 0&&(this.specularMap=e[t.specularMap]||null),t.specularIntensityMap!==void 0&&(this.specularIntensityMap=e[t.specularIntensityMap]||null),t.specularColorMap!==void 0&&(this.specularColorMap=e[t.specularColorMap]||null),t.envMap!==void 0&&(this.envMap=e[t.envMap]||null),t.envMapRotation!==void 0&&this.envMapRotation.fromArray(t.envMapRotation),t.envMapIntensity!==void 0&&(this.envMapIntensity=t.envMapIntensity),t.reflectivity!==void 0&&(this.reflectivity=t.reflectivity),t.refractionRatio!==void 0&&(this.refractionRatio=t.refractionRatio),t.lightMap!==void 0&&(this.lightMap=e[t.lightMap]||null),t.lightMapIntensity!==void 0&&(this.lightMapIntensity=t.lightMapIntensity),t.aoMap!==void 0&&(this.aoMap=e[t.aoMap]||null),t.aoMapIntensity!==void 0&&(this.aoMapIntensity=t.aoMapIntensity),t.gradientMap!==void 0&&(this.gradientMap=e[t.gradientMap]||null),t.clearcoatMap!==void 0&&(this.clearcoatMap=e[t.clearcoatMap]||null),t.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=e[t.clearcoatRoughnessMap]||null),t.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=e[t.clearcoatNormalMap]||null),t.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new Jt().fromArray(t.clearcoatNormalScale)),t.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=e[t.diffuseRoughnessMap]||null),t.iridescenceMap!==void 0&&(this.iridescenceMap=e[t.iridescenceMap]||null),t.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=e[t.iridescenceThicknessMap]||null),t.transmissionMap!==void 0&&(this.transmissionMap=e[t.transmissionMap]||null),t.thicknessMap!==void 0&&(this.thicknessMap=e[t.thicknessMap]||null),t.anisotropyMap!==void 0&&(this.anisotropyMap=e[t.anisotropyMap]||null),t.sheenColorMap!==void 0&&(this.sheenColorMap=e[t.sheenColorMap]||null),t.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=e[t.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,n=null;if(e!==null){let s=e.length;n=new Array(s);for(let a=0;a!==s;++a)n[a]=e[a].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.allowOverride=t.allowOverride,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}};var pn=new U,lh=new U,_r=new U,Mr=new U,io=class{constructor(t=new U,e=new U(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,pn)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);let n=e.dot(this.direction);return n<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){let e=pn.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(pn.copy(this.origin).addScaledVector(this.direction,e),pn.distanceToSquared(t))}distanceSqToSegment(t,e,n,s){lh.copy(t).add(e).multiplyScalar(.5),_r.copy(e).sub(t).normalize(),Mr.copy(this.origin).sub(lh);let a=t.distanceTo(e)*.5,r=-this.direction.dot(_r),o=Mr.dot(this.direction),l=-Mr.dot(_r),h=Mr.lengthSq(),c=Math.abs(1-r*r),f,d,p,u;if(c>0)if(f=r*l-o,d=r*o-l,u=a*c,f>=0)if(d>=-u)if(d<=u){let y=1/c;f*=y,d*=y,p=f*(f+r*d+2*o)+d*(r*f+d+2*l)+h}else d=a,f=Math.max(0,-(r*d+o)),p=-f*f+d*(d+2*l)+h;else d=-a,f=Math.max(0,-(r*d+o)),p=-f*f+d*(d+2*l)+h;else d<=-u?(f=Math.max(0,-(-r*a+o)),d=f>0?-a:Math.min(Math.max(-a,-l),a),p=-f*f+d*(d+2*l)+h):d<=u?(f=0,d=Math.min(Math.max(-a,-l),a),p=d*(d+2*l)+h):(f=Math.max(0,-(r*a+o)),d=f>0?a:Math.min(Math.max(-a,-l),a),p=-f*f+d*(d+2*l)+h);else d=r>0?-a:a,f=Math.max(0,-(r*d+o)),p=-f*f+d*(d+2*l)+h;return n&&n.copy(this.origin).addScaledVector(this.direction,f),s&&s.copy(lh).addScaledVector(_r,d),p}intersectSphere(t,e){if(t.radius<0)return null;pn.subVectors(t.center,this.origin);let n=pn.dot(this.direction),s=pn.dot(pn)-n*n,a=t.radius*t.radius;if(s>a)return null;let r=Math.sqrt(a-s),o=n-r,l=n+r;return l<0?null:o<0?this.at(l,e):this.at(o,e)}intersectsSphere(t){return t.radius<0?!1:this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){let e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(t.normal)+t.constant)/e;return n>=0?n:null}intersectPlane(t,e){let n=this.distanceToPlane(t);return n===null?null:this.at(n,e)}intersectsPlane(t){let e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let n,s,a,r,o,l,h=1/this.direction.x,c=1/this.direction.y,f=1/this.direction.z,d=this.origin;return h>=0?(n=(t.min.x-d.x)*h,s=(t.max.x-d.x)*h):(n=(t.max.x-d.x)*h,s=(t.min.x-d.x)*h),c>=0?(a=(t.min.y-d.y)*c,r=(t.max.y-d.y)*c):(a=(t.max.y-d.y)*c,r=(t.min.y-d.y)*c),n>r||a>s||((a>n||isNaN(n))&&(n=a),(r<s||isNaN(s))&&(s=r),f>=0?(o=(t.min.z-d.z)*f,l=(t.max.z-d.z)*f):(o=(t.max.z-d.z)*f,l=(t.min.z-d.z)*f),n>l||o>s)||((o>n||n!==n)&&(n=o),(l<s||s!==s)&&(s=l),s<0)?null:this.at(n>=0?n:s,e)}intersectsBox(t){return this.intersectBox(t,pn)!==null}intersectTriangle(t,e,n,s,a){let r=this.origin,o=this.direction,l=o.x,h=o.y,c=o.z,f=t.x-r.x,d=t.y-r.y,p=t.z-r.z,u=e.x-r.x,y=e.y-r.y,m=e.z-r.z,g=n.x-r.x,M=n.y-r.y,E=n.z-r.z,b=Math.abs(l),w=Math.abs(h),v=Math.abs(c),x,T,C,R,N,z,L,H,W,K,G,j;if(b>=w&&b>=v?(C=l,z=f,W=u,j=g,l>=0?(x=h,T=c,R=d,N=p,L=y,H=m,K=M,G=E):(x=c,T=h,R=p,N=d,L=m,H=y,K=E,G=M)):w>=v?(C=h,z=d,W=y,j=M,h>=0?(x=c,T=l,R=p,N=f,L=m,H=u,K=E,G=g):(x=l,T=c,R=f,N=p,L=u,H=m,K=g,G=E)):(C=c,z=p,W=m,j=E,c>=0?(x=l,T=h,R=f,N=d,L=u,H=y,K=g,G=M):(x=h,T=l,R=d,N=f,L=y,H=u,K=M,G=g)),C===0)return null;let X=x/C,Q=T/C,_t=1/C,tt=R-X*z,Gt=N-Q*z,$=L-X*W,mt=H-Q*W,et=K-X*j,yt=G-Q*j,rt=et*mt-yt*$,Dt=tt*yt-Gt*et,re=$*Gt-mt*tt;if(s){if(rt<0||Dt<0||re<0)return null}else if((rt<0||Dt<0||re<0)&&(rt>0||Dt>0||re>0))return null;let Ct=rt+Dt+re;if(Ct===0)return null;let ee=_t*(rt*z+Dt*W+re*j);return(Ct>0?ee<0:ee>0)?null:this.at(ee/Ct,a)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},no=class extends ts{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new zt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new _i,this.combine=Eh,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}},f0=new ne,Jn=new io,wr=new Os,p0=new U,Sr=new U,Tr=new U,Er=new U,m0=new U,g0=new U,y0=new U,Ar=new Jt,Rr=new Jt,Ir=new Jt,hh=new se,Cr=new se,x0=new U,Pr=new U,ye=class extends tn{constructor(t=new ii,e=new no){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0?this.morphTargetInfluences=t.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,t.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this.count=t.count,this}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let s=e[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let a=0,r=s.length;a<r;a++){let o=s[a].name||String(a);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=a}}}}getVertexPosition(t,e){return this.getVertexAttribute("position",t,e)}getVertexAttribute(t,e,n){let s=this.geometry,a=s.attributes[t],r=s.morphAttributes[t],o=s.morphTargetsRelative;n.fromBufferAttribute(a,e);let l=this.morphTargetInfluences;if(r&&l){Cr.setScalar(0);for(let h=0,c=r.length;h<c;h++){let f=l[h];f!==0&&(hh.fromBufferAttribute(r[h],e),o?Cr.addScaledVector(hh,f):Cr.addScaledVector(hh.sub(n),f))}n.add(Cr)}return n}intersectsFrustum(t){return t.intersectsObject(this)}raycast(t,e){let n=this.geometry,s=this.material,a=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),wr.copy(n.boundingSphere),wr.applyMatrix4(a),Jn.copy(t.ray).recast(t.near),!(wr.containsPoint(Jn.origin)===!1&&(Jn.intersectSphere(wr,p0)===null||Jn.origin.distanceToSquared(p0)>(t.far-t.near)**2))&&(f0.copy(a).invert(),Jn.copy(t.ray).applyMatrix4(f0),!(n.boundingBox!==null&&Jn.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(t,e,Jn)))}_computeIntersections(t,e,n){let s,a=this.geometry,r=this.material,o=a.index,l=a.attributes.position,h=a.attributes.uv,c=a.attributes.uv1,f=a.attributes.normal,d=a.groups,p=a.drawRange;if(o!==null)if(Array.isArray(r))for(let u=0,y=d.length;u<y;u++){let m=d[u],g=r[m.materialIndex],M=Math.max(m.start,p.start),E=Math.min(o.count,Math.min(m.start+m.count,p.start+p.count));for(let b=M,w=E;b<w;b+=3){let v=o.getX(b),x=o.getX(b+1),T=o.getX(b+2);s=kr(this,g,t,n,h,c,f,v,x,T),s&&(s.faceIndex=Math.floor(b/3),s.face.materialIndex=m.materialIndex,e.push(s))}}else{let u=Math.max(0,p.start),y=Math.min(o.count,p.start+p.count);for(let m=u,g=y;m<g;m+=3){let M=o.getX(m),E=o.getX(m+1),b=o.getX(m+2);s=kr(this,r,t,n,h,c,f,M,E,b),s&&(s.faceIndex=Math.floor(m/3),e.push(s))}}else if(l!==void 0)if(Array.isArray(r))for(let u=0,y=d.length;u<y;u++){let m=d[u],g=r[m.materialIndex],M=Math.max(m.start,p.start),E=Math.min(l.count,Math.min(m.start+m.count,p.start+p.count));for(let b=M,w=E;b<w;b+=3){let v=b,x=b+1,T=b+2;s=kr(this,g,t,n,h,c,f,v,x,T),s&&(s.faceIndex=Math.floor(b/3),s.face.materialIndex=m.materialIndex,e.push(s))}}else{let u=Math.max(0,p.start),y=Math.min(l.count,p.start+p.count);for(let m=u,g=y;m<g;m+=3){let M=m,E=m+1,b=m+2;s=kr(this,r,t,n,h,c,f,M,E,b),s&&(s.faceIndex=Math.floor(m/3),e.push(s))}}}};function wf(i,t,e,n,s,a,r,o){let l;if(t.side===ni?l=n.intersectTriangle(r,a,s,!0,o):l=n.intersectTriangle(s,a,r,t.side===Dn,o),l===null)return null;Pr.copy(o),Pr.applyMatrix4(i.matrixWorld);let h=e.ray.origin.distanceTo(Pr);return h<e.near||h>e.far?null:{distance:h,point:Pr.clone(),object:i}}function kr(i,t,e,n,s,a,r,o,l,h){i.getVertexAttribute("position",o,Sr),i.getVertexAttribute("position",l,Tr),i.getVertexAttribute("position",h,Er);let c=wf(i,t,e,n,Sr,Tr,Er,x0);if(c){let f=new U;ba.getBarycoord(x0,Sr,Tr,Er,f),s&&(i.getVertexAttribute("uv",o,Ar),i.getVertexAttribute("uv",l,Rr),i.getVertexAttribute("uv",h,Ir),c.uv=new Jt().addScaledVector(Ar,f.x).addScaledVector(Rr,f.y).addScaledVector(Ir,f.z)),a&&(i.getVertexAttribute("uv1",o,Ar),i.getVertexAttribute("uv1",l,Rr),i.getVertexAttribute("uv1",h,Ir),c.uv1=new Jt().addScaledVector(Ar,f.x).addScaledVector(Rr,f.y).addScaledVector(Ir,f.z)),r&&(i.getVertexAttribute("normal",o,m0),i.getVertexAttribute("normal",l,g0),i.getVertexAttribute("normal",h,y0),c.normal=new U().addScaledVector(m0,f.x).addScaledVector(g0,f.y).addScaledVector(y0,f.z),c.normal.dot(n.direction)>0&&c.normal.multiplyScalar(-1));let d={a:o,b:l,c:h,normal:new U,materialIndex:0};ba.getNormal(Sr,Tr,Er,d.normal),c.face=d,c.barycoord=f}return c}var so=class extends Ge{constructor(t=null,e=1,n=1,s,a,r,o,l,h=ve,c=ve,f,d){super(null,r,o,l,h,c,s,a,f,d),this.isDataTexture=!0,this.image={data:t,width:e,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var gn=class extends Se{constructor(t,e,n,s=1){super(t,e,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=s}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}toJSON(){let t=super.toJSON();return t.meshPerAttribute=this.meshPerAttribute,t.isInstancedBufferAttribute=!0,t}};var Kn=new Os,Sf=new Jt(.5,.5),Dr=new U,es=class{constructor(t=new Bi,e=new Bi,n=new Bi,s=new Bi,a=new Bi,r=new Bi){this.planes=[t,e,n,s,a,r]}set(t,e,n,s,a,r){let o=this.planes;return o[0].copy(t),o[1].copy(e),o[2].copy(n),o[3].copy(s),o[4].copy(a),o[5].copy(r),this}copy(t){let e=this.planes;for(let n=0;n<6;n++)e[n].copy(t.planes[n]);return this}setFromProjectionMatrix(t,e=vi,n=!1){let s=this.planes,a=t.elements,r=a[0],o=a[1],l=a[2],h=a[3],c=a[4],f=a[5],d=a[6],p=a[7],u=a[8],y=a[9],m=a[10],g=a[11],M=a[12],E=a[13],b=a[14],w=a[15];if(s[0].setComponents(h-r,p-c,g-u,w-M).normalize(),s[1].setComponents(h+r,p+c,g+u,w+M).normalize(),s[2].setComponents(h+o,p+f,g+y,w+E).normalize(),s[3].setComponents(h-o,p-f,g-y,w-E).normalize(),n)s[4].setComponents(l,d,m,b).normalize(),s[5].setComponents(h-l,p-d,g-m,w-b).normalize();else if(s[4].setComponents(h-l,p-d,g-m,w-b).normalize(),e===vi)s[5].setComponents(h+l,p+d,g+m,w+b).normalize();else if(e===pa)s[5].setComponents(l,d,m,b).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),Kn.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{let e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),Kn.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(Kn)}intersectsSprite(t){Kn.center.set(0,0,0);let e=Sf.distanceTo(t.center);return Kn.radius=.7071067811865476+e,Kn.applyMatrix4(t.matrixWorld),this.intersectsSphere(Kn)}intersectsSphere(t){let e=this.planes,n=t.center,s=-t.radius;for(let a=0;a<6;a++)if(e[a].distanceToPoint(n)<s)return!1;return!0}intersectsBox(t){let e=this.planes;for(let n=0;n<6;n++){let s=e[n];if(Dr.x=s.normal.x>0?t.max.x:t.min.x,Dr.y=s.normal.y>0?t.max.y:t.min.y,Dr.z=s.normal.z>0?t.max.z:t.min.z,s.distanceToPoint(Dr)<0)return!1}return!0}containsPoint(t){let e=this.planes;for(let n=0;n<6;n++)if(e[n].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},b0=new ne,ao=class i{constructor(){this.coordinateSystem=vi,this._frustums=[],this._count=0}setFromArrayCamera(t){let e=t.cameras,n=this._frustums;for(let s=0;s<e.length;s++){let a=e[s];b0.multiplyMatrices(a.projectionMatrix,a.matrixWorldInverse),n[s]===void 0&&(n[s]=new es),n[s].setFromProjectionMatrix(b0,a.coordinateSystem,a.reversedDepth)}return this._count=e.length,this}getFrustum(t){return this._frustums[t]}intersectsObject(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsObject(t))return!0;return!1}intersectsSprite(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsSprite(t))return!0;return!1}intersectsSphere(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsSphere(t))return!0;return!1}intersectsBox(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsBox(t))return!0;return!1}containsPoint(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].containsPoint(t))return!0;return!1}copy(t){this.coordinateSystem=t.coordinateSystem;let e=this._frustums,n=t._frustums;for(let s=0;s<t._count;s++)e[s]===void 0&&(e[s]=new es),e[s].copy(n[s]);return this._count=t._count,this}clone(){return new i().copy(this)}};var Ma=class extends Ge{constructor(t=[],e=xn,n,s,a,r,o,l,h,c){super(t,e,n,s,a,r,o,l,h,c),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}},is=class extends Ge{constructor(t,e,n,s,a,r,o,l,h){super(t,e,n,s,a,r,o,l,h),this.isCanvasTexture=!0,this.needsUpdate=!0}};var yn=class extends Ge{constructor(t,e,n=zi,s,a,r,o=ve,l=ve,h,c=ji,f=1){if(c!==ji&&c!==nn)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let d={width:t,height:e,depth:f};super(d,s,a,r,o,l,c,n,h),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.source=new Ns(Object.assign({},t.image)),this.compareFunction=t.compareFunction,this}toJSON(t){let e=super.toJSON(t);return e.compareFunction=this.compareFunction,e}},wa=class extends yn{constructor(t,e=zi,n=xn,s,a,r=ve,o=ve,l,h=ji){let c={width:t,height:t,depth:1},f=[c,c,c,c,c,c];super(t,t,e,n,s,a,r,o,l,h),this.image=f,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(t){this.image=t}},Sa=class extends Ge{constructor(t=null){super(),this.sourceTexture=t,this.isExternalTexture=!0}copy(t){return super.copy(t),this.sourceTexture=t.sourceTexture,this}},Fs=class i extends ii{constructor(t=1,e=1,n=1,s=1,a=1,r=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:s,heightSegments:a,depthSegments:r};let o=this;s=Math.floor(s),a=Math.floor(a),r=Math.floor(r);let l=[],h=[],c=[],f=[],d=0,p=0;u("z","y","x",-1,-1,n,e,t,r,a,0),u("z","y","x",1,-1,n,e,-t,r,a,1),u("x","z","y",1,1,t,n,e,s,r,2),u("x","z","y",1,-1,t,n,-e,s,r,3),u("x","y","z",1,-1,t,e,n,s,a,4),u("x","y","z",-1,-1,t,e,-n,s,a,5),this.setIndex(l),this.setAttribute("position",new ti(h,3)),this.setAttribute("normal",new ti(c,3)),this.setAttribute("uv",new ti(f,2));function u(y,m,g,M,E,b,w,v,x,T,C){let R=b/x,N=w/T,z=b/2,L=w/2,H=v/2,W=x+1,K=T+1,G=0,j=0,X=new U;for(let Q=0;Q<K;Q++){let _t=Q*N-L;for(let tt=0;tt<W;tt++){let Gt=tt*R-z;X[y]=Gt*M,X[m]=_t*E,X[g]=H,h.push(X.x,X.y,X.z),X[y]=0,X[m]=0,X[g]=v>0?1:-1,c.push(X.x,X.y,X.z),f.push(tt/x),f.push(1-Q/T),G+=1}}for(let Q=0;Q<T;Q++)for(let _t=0;_t<x;_t++){let tt=d+_t+W*Q,Gt=d+_t+W*(Q+1),$=d+(_t+1)+W*(Q+1),mt=d+(_t+1)+W*Q;l.push(tt,Gt,mt),l.push(Gt,$,mt),j+=6}o.addGroup(p,j,C),p+=j,d+=G}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}};var Ta=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){Ot("Curve: .getPoint() not implemented.")}getPointAt(t,e){let n=this.getUtoTmapping(t);return this.getPoint(n,e)}getPoints(t=5){let e=[];for(let n=0;n<=t;n++)e.push(this.getPoint(n/t));return e}getSpacedPoints(t=5){let e=[];for(let n=0;n<=t;n++)e.push(this.getPointAt(n/t));return e}getLength(){let t=this.getLengths();return t[t.length-1]}getLengths(t=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===t+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let e=[],n,s=this.getPoint(0),a=0;e.push(0);for(let r=1;r<=t;r++)n=this.getPoint(r/t),a+=n.distanceTo(s),e.push(a),s=n;return this.cacheArcLengths=e,e}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(t,e=null){let n=this.getLengths(),s=0,a=n.length,r;e?r=e:r=t*n[a-1];let o=0,l=a-1,h;for(;o<=l;)if(s=Math.floor(o+(l-o)/2),h=n[s]-r,h<0)o=s+1;else if(h>0)l=s-1;else{l=s;break}if(s=l,n[s]===r)return s/(a-1);let c=n[s],d=n[s+1]-c,p=(r-c)/d;return(s+p)/(a-1)}getTangent(t,e){let s=t-1e-4,a=t+1e-4;s<0&&(s=0),a>1&&(a=1);let r=this.getPoint(s),o=this.getPoint(a),l=e||(r.isVector2?new Jt:new U);return l.copy(o).sub(r).normalize(),l}getTangentAt(t,e){let n=this.getUtoTmapping(t);return this.getTangent(n,e)}computeFrenetFrames(t,e=!1){let n=new U,s=[],a=[],r=[],o=new U,l=new ne;for(let p=0;p<=t;p++){let u=p/t;s[p]=this.getTangentAt(u,new U)}a[0]=new U,r[0]=new U;let h=Number.MAX_VALUE,c=Math.abs(s[0].x),f=Math.abs(s[0].y),d=Math.abs(s[0].z);c<=h&&(h=c,n.set(1,0,0)),f<=h&&(h=f,n.set(0,1,0)),d<=h&&n.set(0,0,1),o.crossVectors(s[0],n).normalize(),a[0].crossVectors(s[0],o),r[0].crossVectors(s[0],a[0]);for(let p=1;p<=t;p++){if(a[p]=a[p-1].clone(),r[p]=r[p-1].clone(),o.crossVectors(s[p-1],s[p]),o.length()>Number.EPSILON){o.normalize();let u=Math.acos(Zt(s[p-1].dot(s[p]),-1,1));a[p].applyMatrix4(l.makeRotationAxis(o,u))}r[p].crossVectors(s[p],a[p])}if(e===!0){let p=Math.acos(Zt(a[0].dot(a[t]),-1,1));p/=t,s[0].dot(o.crossVectors(a[0],a[t]))>0&&(p=-p);for(let u=1;u<=t;u++)a[u].applyMatrix4(l.makeRotationAxis(s[u],p*u)),r[u].crossVectors(s[u],a[u])}return{tangents:s,normals:a,binormals:r}}clone(){return new this.constructor().copy(this)}copy(t){return this.arcLengthDivisions=t.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let t={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return t.arcLengthDivisions=this.arcLengthDivisions,t.type=this.type,t}fromJSON(t){return this.arcLengthDivisions=t.arcLengthDivisions,this.cacheArcLengths=null,this}};function Zh(){let i=0,t=0,e=0,n=0;function s(a,r,o,l){i=a,t=o,e=-3*a+3*r-2*o-l,n=2*a-2*r+o+l}return{initCatmullRom:function(a,r,o,l,h){s(r,o,h*(o-a),h*(l-r))},initNonuniformCatmullRom:function(a,r,o,l,h,c,f){let d=(r-a)/h-(o-a)/(h+c)+(o-r)/c,p=(o-r)/c-(l-r)/(c+f)+(l-o)/f;d*=c,p*=c,s(r,o,d,p)},calc:function(a){let r=a*a,o=r*a;return i+t*a+e*r+n*o}}}var v0=new U,_0=new U,ch=new Zh,uh=new Zh,dh=new Zh,Ea=class extends Ta{constructor(t=[],e=!1,n="centripetal",s=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=t,this.closed=e,this.curveType=n,this.tension=s}getPoint(t,e=new U){let n=e,s=this.points,a=s.length,r=(a-(this.closed?0:1))*t,o=Math.floor(r),l=r-o;this.closed?o+=o>0?0:(Math.floor(Math.abs(o)/a)+1)*a:l===0&&o===a-1&&(o=a-2,l=1);let h,c;this.closed||o>0?h=s[(o-1)%a]:(_0.subVectors(s[0],s[1]).add(s[0]),h=_0);let f=s[o%a],d=s[(o+1)%a];if(this.closed||o+2<a?c=s[(o+2)%a]:(v0.subVectors(s[a-1],s[a-2]).add(s[a-1]),c=v0),this.curveType==="centripetal"||this.curveType==="chordal"){let p=this.curveType==="chordal"?.5:.25,u=Math.pow(h.distanceToSquared(f),p),y=Math.pow(f.distanceToSquared(d),p),m=Math.pow(d.distanceToSquared(c),p);y<1e-4&&(y=1),u<1e-4&&(u=y),m<1e-4&&(m=y),ch.initNonuniformCatmullRom(h.x,f.x,d.x,c.x,u,y,m),uh.initNonuniformCatmullRom(h.y,f.y,d.y,c.y,u,y,m),dh.initNonuniformCatmullRom(h.z,f.z,d.z,c.z,u,y,m)}else this.curveType==="catmullrom"&&(ch.initCatmullRom(h.x,f.x,d.x,c.x,this.tension),uh.initCatmullRom(h.y,f.y,d.y,c.y,this.tension),dh.initCatmullRom(h.z,f.z,d.z,c.z,this.tension));return n.set(ch.calc(l),uh.calc(l),dh.calc(l)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let s=t.points[e];this.points.push(s.clone())}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){let s=this.points[e];t.points.push(s.toArray())}return t.closed=this.closed,t.curveType=this.curveType,t.tension=this.tension,t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let s=t.points[e];this.points.push(new U().fromArray(s))}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}};var Aa=class extends Ta{constructor(t=new U,e=new U){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=t,this.v2=e}getPoint(t,e=new U){let n=e;return t===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(t).add(this.v1)),n}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new U){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}};function Tf(i,t,e=2){let n=t&&t.length,s=n?t[0]*e:i.length,a=du(i,0,s,e,!0),r=[];if(!a||a.next===a.prev)return r;let o,l,h;if(n&&(a=Cf(i,t,a,e)),i.length>80*e){o=i[0],l=i[1];let c=o,f=l;for(let d=e;d<s;d+=e){let p=i[d],u=i[d+1];p<o&&(o=p),u<l&&(l=u),p>c&&(c=p),u>f&&(f=u)}h=Math.max(c-o,f-l),h=h!==0?32767/h:0}return Ra(a,r,e,o,l,h,0),r}function du(i,t,e,n,s){let a;if(s===Hf(i,t,e,n)>0)for(let r=t;r<e;r+=n)a=M0(r/n|0,i[r],i[r+1],a);else for(let r=e-n;r>=t;r-=n)a=M0(r/n|0,i[r],i[r+1],a);return a&&Bs(a,a.next)&&(Ca(a),a=a.next),a}function ns(i,t){if(!i)return i;t||(t=i);let e=i,n;do if(n=!1,!e.steiner&&(Bs(e,e.next)||be(e.prev,e,e.next)===0)){if(Ca(e),e=t=e.prev,e===e.next)break;n=!0}else e=e.next;while(n||e!==t);return t}function Ra(i,t,e,n,s,a,r){if(!i)return;!r&&a&&Nf(i,n,s,a);let o=i;for(;i.prev!==i.next;){let l=i.prev,h=i.next;if(a?Af(i,n,s,a):Ef(i)){t.push(l.i,i.i,h.i),Ca(i),i=h.next,o=h.next;continue}if(i=h,i===o){r?r===1?(i=Rf(ns(i),t),Ra(i,t,e,n,s,a,2)):r===2&&If(i,t,e,n,s,a):Ra(ns(i),t,e,n,s,a,1);break}}}function Ef(i){let t=i.prev,e=i,n=i.next;if(be(t,e,n)>=0)return!1;let s=t.x,a=e.x,r=n.x,o=t.y,l=e.y,h=n.y,c=Math.min(s,a,r),f=Math.min(o,l,h),d=Math.max(s,a,r),p=Math.max(o,l,h),u=n.next;for(;u!==t;){if(u.x>=c&&u.x<=d&&u.y>=f&&u.y<=p&&ua(s,o,a,l,r,h,u.x,u.y)&&be(u.prev,u,u.next)>=0)return!1;u=u.next}return!0}function Af(i,t,e,n){let s=i.prev,a=i,r=i.next;if(be(s,a,r)>=0)return!1;let o=s.x,l=a.x,h=r.x,c=s.y,f=a.y,d=r.y,p=Math.min(o,l,h),u=Math.min(c,f,d),y=Math.max(o,l,h),m=Math.max(c,f,d),g=yh(p,u,t,e,n),M=yh(y,m,t,e,n),E=i.prevZ,b=i.nextZ;for(;E&&E.z>=g&&b&&b.z<=M;){if(E.x>=p&&E.x<=y&&E.y>=u&&E.y<=m&&E!==s&&E!==r&&ua(o,c,l,f,h,d,E.x,E.y)&&be(E.prev,E,E.next)>=0||(E=E.prevZ,b.x>=p&&b.x<=y&&b.y>=u&&b.y<=m&&b!==s&&b!==r&&ua(o,c,l,f,h,d,b.x,b.y)&&be(b.prev,b,b.next)>=0))return!1;b=b.nextZ}for(;E&&E.z>=g;){if(E.x>=p&&E.x<=y&&E.y>=u&&E.y<=m&&E!==s&&E!==r&&ua(o,c,l,f,h,d,E.x,E.y)&&be(E.prev,E,E.next)>=0)return!1;E=E.prevZ}for(;b&&b.z<=M;){if(b.x>=p&&b.x<=y&&b.y>=u&&b.y<=m&&b!==s&&b!==r&&ua(o,c,l,f,h,d,b.x,b.y)&&be(b.prev,b,b.next)>=0)return!1;b=b.nextZ}return!0}function Rf(i,t){let e=i;do{let n=e.prev,s=e.next.next;!Bs(n,s)&&pu(n,e,e.next,s)&&Ia(n,s)&&Ia(s,n)&&(t.push(n.i,e.i,s.i),Ca(e),Ca(e.next),e=i=s),e=e.next}while(e!==i);return ns(e)}function If(i,t,e,n,s,a){let r=i;do{let o=r.next.next;for(;o!==r.prev;){if(r.i!==o.i&&Ff(r,o)){let l=mu(r,o);r=ns(r,r.next),l=ns(l,l.next),Ra(r,t,e,n,s,a,0),Ra(l,t,e,n,s,a,0);return}o=o.next}r=r.next}while(r!==i)}function Cf(i,t,e,n){let s=[];for(let a=0,r=t.length;a<r;a++){let o=t[a]*n,l=a<r-1?t[a+1]*n:i.length,h=du(i,o,l,n,!1);h===h.next&&(h.steiner=!0),s.push(Of(h))}s.sort(Pf);for(let a=0;a<s.length;a++)e=kf(s[a],e);return e}function Pf(i,t){let e=i.x-t.x;if(e===0&&(e=i.y-t.y,e===0)){let n=(i.next.y-i.y)/(i.next.x-i.x),s=(t.next.y-t.y)/(t.next.x-t.x);e=n-s}return e}function kf(i,t){let e=Df(i,t);if(!e)return t;let n=mu(e,i);return ns(n,n.next),ns(e,e.next)}function Df(i,t){let e=t,n=i.x,s=i.y,a=-1/0,r;if(Bs(i,e))return e;do{if(Bs(i,e.next))return e.next;if(s<=e.y&&s>=e.next.y&&e.next.y!==e.y){let f=e.x+(s-e.y)*(e.next.x-e.x)/(e.next.y-e.y);if(f<=n&&f>a&&(a=f,r=e.x<e.next.x?e:e.next,f===n))return r}e=e.next}while(e!==t);if(!r)return null;let o=r,l=r.x,h=r.y,c=1/0;e=r;do{if(n>=e.x&&e.x>=l&&n!==e.x&&fu(s<h?n:a,s,l,h,s<h?a:n,s,e.x,e.y)){let f=Math.abs(s-e.y)/(n-e.x);Ia(e,i)&&(f<c||f===c&&(e.x>r.x||e.x===r.x&&Lf(r,e)))&&(r=e,c=f)}e=e.next}while(e!==o);return r}function Lf(i,t){return be(i.prev,i,t.prev)<0&&be(t.next,i,i.next)<0}function Nf(i,t,e,n){let s=i;do s.z===0&&(s.z=yh(s.x,s.y,t,e,n)),s.prevZ=s.prev,s.nextZ=s.next,s=s.next;while(s!==i);s.prevZ.nextZ=null,s.prevZ=null,Uf(s)}function Uf(i){let t,e=1;do{let n=i,s;i=null;let a=null;for(t=0;n;){t++;let r=n,o=0;for(let h=0;h<e&&(o++,r=r.nextZ,!!r);h++);let l=e;for(;o>0||l>0&&r;)o!==0&&(l===0||!r||n.z<=r.z)?(s=n,n=n.nextZ,o--):(s=r,r=r.nextZ,l--),a?a.nextZ=s:i=s,s.prevZ=a,a=s;n=r}a.nextZ=null,e*=2}while(t>1);return i}function yh(i,t,e,n,s){return i=(i-e)*s|0,t=(t-n)*s|0,i=(i|i<<8)&16711935,i=(i|i<<4)&252645135,i=(i|i<<2)&858993459,i=(i|i<<1)&1431655765,t=(t|t<<8)&16711935,t=(t|t<<4)&252645135,t=(t|t<<2)&858993459,t=(t|t<<1)&1431655765,i|t<<1}function Of(i){let t=i,e=i;do(t.x<e.x||t.x===e.x&&t.y<e.y)&&(e=t),t=t.next;while(t!==i);return e}function fu(i,t,e,n,s,a,r,o){return(s-r)*(t-o)>=(i-r)*(a-o)&&(i-r)*(n-o)>=(e-r)*(t-o)&&(e-r)*(a-o)>=(s-r)*(n-o)}function ua(i,t,e,n,s,a,r,o){return!(i===r&&t===o)&&fu(i,t,e,n,s,a,r,o)}function Ff(i,t){return i.next.i!==t.i&&i.prev.i!==t.i&&!Bf(i,t)&&(Ia(i,t)&&Ia(t,i)&&zf(i,t)&&(be(i.prev,i,t.prev)||be(i,t.prev,t))||Bs(i,t)&&be(i.prev,i,i.next)>0&&be(t.prev,t,t.next)>0)}function be(i,t,e){return(t.y-i.y)*(e.x-t.x)-(t.x-i.x)*(e.y-t.y)}function Bs(i,t){return i.x===t.x&&i.y===t.y}function pu(i,t,e,n){let s=Nr(be(i,t,e)),a=Nr(be(i,t,n)),r=Nr(be(e,n,i)),o=Nr(be(e,n,t));return!!(s!==a&&r!==o||s===0&&Lr(i,e,t)||a===0&&Lr(i,n,t)||r===0&&Lr(e,i,n)||o===0&&Lr(e,t,n))}function Lr(i,t,e){return t.x<=Math.max(i.x,e.x)&&t.x>=Math.min(i.x,e.x)&&t.y<=Math.max(i.y,e.y)&&t.y>=Math.min(i.y,e.y)}function Nr(i){return i>0?1:i<0?-1:0}function Bf(i,t){let e=i;do{if(e.i!==i.i&&e.next.i!==i.i&&e.i!==t.i&&e.next.i!==t.i&&pu(e,e.next,i,t))return!0;e=e.next}while(e!==i);return!1}function Ia(i,t){return be(i.prev,i,i.next)<0?be(i,t,i.next)>=0&&be(i,i.prev,t)>=0:be(i,t,i.prev)<0||be(i,i.next,t)<0}function zf(i,t){let e=i,n=!1,s=(i.x+t.x)/2,a=(i.y+t.y)/2;do e.y>a!=e.next.y>a&&e.next.y!==e.y&&s<(e.next.x-e.x)*(a-e.y)/(e.next.y-e.y)+e.x&&(n=!n),e=e.next;while(e!==i);return n}function mu(i,t){let e=xh(i.i,i.x,i.y),n=xh(t.i,t.x,t.y),s=i.next,a=t.prev;return i.next=t,t.prev=i,e.next=s,s.prev=e,n.next=e,e.prev=n,a.next=n,n.prev=a,n}function M0(i,t,e,n){let s=xh(i,t,e);return n?(s.next=n.next,s.prev=n,n.next.prev=s,n.next=s):(s.prev=s,s.next=s),s}function Ca(i){i.next.prev=i.prev,i.prev.next=i.next,i.prevZ&&(i.prevZ.nextZ=i.nextZ),i.nextZ&&(i.nextZ.prevZ=i.prevZ)}function xh(i,t,e){return{i,x:t,y:e,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function Hf(i,t,e,n){let s=0;for(let a=t,r=e-n;a<e;a+=n)s+=(i[r]-i[a])*(i[a+1]+i[r+1]),r=a;return s}var bh=class{static triangulate(t,e,n=2){return Tf(t,e,n)}},Pa=class i{static area(t){let e=t.length,n=0;for(let s=e-1,a=0;a<e;s=a++)n+=t[s].x*t[a].y-t[a].x*t[s].y;return n*.5}static isClockWise(t){return i.area(t)<0}static triangulateShape(t,e){let n=[],s=[],a=[];w0(t),S0(n,t);let r=t.length;e.forEach(w0);for(let l=0;l<e.length;l++)s.push(r),r+=e[l].length,S0(n,e[l]);let o=bh.triangulate(n,s);for(let l=0;l<o.length;l+=3)a.push(o.slice(l,l+3));return a}};function w0(i){let t=i.length;t>2&&i[t-1].equals(i[0])&&i.pop()}function S0(i,t){for(let e=0;e<t.length;e++)i.push(t[e].x),i.push(t[e].y)}var Mi=class i extends ii{constructor(t=1,e=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:n,heightSegments:s};let a=t/2,r=e/2,o=Math.floor(n),l=Math.floor(s),h=o+1,c=l+1,f=t/o,d=e/l,p=[],u=[],y=[],m=[];for(let g=0;g<c;g++){let M=g*d-r;for(let E=0;E<h;E++){let b=E*f-a;u.push(b,-M,0),y.push(0,0,1),m.push(E/o),m.push(1-g/l)}}for(let g=0;g<l;g++)for(let M=0;M<o;M++){let E=M+h*g,b=M+h*(g+1),w=M+1+h*(g+1),v=M+1+h*g;p.push(E,b,v),p.push(b,w,v)}this.setIndex(p),this.setAttribute("position",new ti(u,3)),this.setAttribute("normal",new ti(y,3)),this.setAttribute("uv",new ti(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.widthSegments,t.heightSegments)}};function hs(i){let t={};for(let e in i){t[e]={};for(let n in i[e]){let s=i[e][n];if(T0(s))s.isRenderTargetTexture?(Ot("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=s.clone();else if(Array.isArray(s))if(T0(s[0])){let a=[];for(let r=0,o=s.length;r<o;r++)a[r]=s[r].clone();t[e][n]=a}else t[e][n]=s.slice();else t[e][n]=s}}return t}function Je(i){let t={};for(let e=0;e<i.length;e++){let n=hs(i[e]);for(let s in n)t[s]=n[s]}return t}function T0(i){return i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)}function Gf(i){let t=[];for(let e=0;e<i.length;e++)t.push(i[e].clone());return t}function Jh(i){let t=i.getRenderTarget();return t===null?i.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:jt.workingColorSpace}var gu={clone:hs,merge:Je},Vf=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Wf=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,en=class extends ts{constructor(t){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Vf,this.fragmentShader=Wf,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=hs(t.uniforms),this.uniformsGroups=Gf(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.linewidth=t.linewidth,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this.defaultAttributeValues=Object.assign({},t.defaultAttributeValues),this.index0AttributeName=t.index0AttributeName,this.uniformsNeedUpdate=t.uniformsNeedUpdate,this}toJSON(t){let e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(let s in this.uniforms){let r=this.uniforms[s].value;r&&r.isTexture?e.uniforms[s]={type:"t",value:r.toJSON(t).uuid}:r&&r.isColor?e.uniforms[s]={type:"c",value:r.getHex()}:r&&r.isVector2?e.uniforms[s]={type:"v2",value:r.toArray()}:r&&r.isVector3?e.uniforms[s]={type:"v3",value:r.toArray()}:r&&r.isVector4?e.uniforms[s]={type:"v4",value:r.toArray()}:r&&r.isMatrix3?e.uniforms[s]={type:"m3",value:r.toArray()}:r&&r.isMatrix4?e.uniforms[s]={type:"m4",value:r.toArray()}:e.uniforms[s]={value:r}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;let n={};for(let s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(e.extensions=n),e}fromJSON(t,e){if(super.fromJSON(t,e),t.uniforms!==void 0)for(let n in t.uniforms){let s=t.uniforms[n];switch(this.uniforms[n]={},s.type){case"t":this.uniforms[n].value=e[s.value]||null;break;case"c":this.uniforms[n].value=new zt().setHex(s.value);break;case"v2":this.uniforms[n].value=new Jt().fromArray(s.value);break;case"v3":this.uniforms[n].value=new U().fromArray(s.value);break;case"v4":this.uniforms[n].value=new se().fromArray(s.value);break;case"m3":this.uniforms[n].value=new Bt().fromArray(s.value);break;case"m4":this.uniforms[n].value=new ne().fromArray(s.value);break;default:this.uniforms[n].value=s.value}}if(t.defines!==void 0&&(this.defines=t.defines),t.vertexShader!==void 0&&(this.vertexShader=t.vertexShader),t.fragmentShader!==void 0&&(this.fragmentShader=t.fragmentShader),t.glslVersion!==void 0&&(this.glslVersion=t.glslVersion),t.extensions!==void 0)for(let n in t.extensions)this.extensions[n]=t.extensions[n];return t.lights!==void 0&&(this.lights=t.lights),t.clipping!==void 0&&(this.clipping=t.clipping),this}},wi=class extends en{constructor(t){super(t),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}};var ro=class extends ts{constructor(t){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=j0,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}},oo=class extends ts{constructor(t){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}};function Is(i,t){return!i||i.constructor===t?i:typeof t.BYTES_PER_ELEMENT=="number"?new t(i):Array.prototype.slice.call(i)}function Ur(i){return i!==void 0&&i.inTangents!==void 0&&i.outTangents!==void 0}var Cn=class{constructor(t,e,n,s){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,s=e[n],a=e[n-1];i:{t:{let r;e:{n:if(!(t<s)){for(let o=n+2;;){if(s===void 0){if(t<a)break n;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===o)break;if(a=s,s=e[++n],t<s)break t}r=e.length;break e}if(!(t>=a)){let o=e[1];t<o&&(n=2,a=o);for(let l=n-2;;){if(a===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(s=a,a=e[--n-1],t>=a)break t}r=n,n=0;break e}break i}for(;n<r;){let o=n+r>>>1;t<e[o]?r=o:n=o+1}if(s=e[n],a=e[n-1],a===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,a,s)}return this.interpolate_(n,a,t,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,s=this.valueSize,a=t*s;for(let r=0;r!==s;++r)e[r]=n[a+r];return e}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},lo=class extends Cn{constructor(t,e,n,s){super(t,e,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:ph,endingEnd:ph}}intervalChanged_(t,e,n){let s=this.parameterPositions,a=t-2,r=t+1,o=s[a],l=s[r];if(o===void 0)switch(this.getSettings_().endingStart){case mh:a=t,o=2*e-n;break;case gh:a=s.length-2,o=e+s[a]-s[a+1];break;default:a=t,o=n}if(l===void 0)switch(this.getSettings_().endingEnd){case mh:r=t,l=2*n-e;break;case gh:r=1,l=n+s[1]-s[0];break;default:r=t-1,l=e}let h=(n-e)*.5,c=this.valueSize;this._weightPrev=h/(e-o),this._weightNext=h/(l-n),this._offsetPrev=a*c,this._offsetNext=r*c}interpolate_(t,e,n,s){let a=this.resultBuffer,r=this.sampleValues,o=this.valueSize,l=t*o,h=l-o,c=this._offsetPrev,f=this._offsetNext,d=this._weightPrev,p=this._weightNext,u=(n-e)/(s-e),y=u*u,m=y*u,g=-d*m+2*d*y-d*u,M=(1+d)*m+(-1.5-2*d)*y+(-.5+d)*u+1,E=(-1-p)*m+(1.5+p)*y+.5*u,b=p*m-p*y;for(let w=0;w!==o;++w)a[w]=g*r[c+w]+M*r[h+w]+E*r[l+w]+b*r[f+w];return a}},ho=class extends Cn{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t,e,n,s){let a=this.resultBuffer,r=this.sampleValues,o=this.valueSize,l=t*o,h=l-o,c=(n-e)/(s-e),f=1-c;for(let d=0;d!==o;++d)a[d]=r[h+d]*f+r[l+d]*c;return a}},co=class extends Cn{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t){return this.copySampleValue_(t-1)}},uo=class extends Cn{interpolate_(t,e,n,s){let a=this.resultBuffer,r=this.sampleValues,o=this.valueSize,l=t*o,h=l-o,c=this.inTangents,f=this.outTangents;if(!c||!f){let u=(n-e)/(s-e),y=1-u;for(let m=0;m!==o;++m)a[m]=r[h+m]*y+r[l+m]*u;return a}let d=o*2,p=t-1;for(let u=0;u!==o;++u){let y=r[h+u],m=r[l+u],g=p*d+u*2,M=f[g],E=f[g+1],b=t*d+u*2,w=c[b],v=c[b+1],x=qf(n,e,M,w,s);a[u]=yu(x,y,E,v,m)}return a}};function yu(i,t,e,n,s){let a=1-i;return a*a*a*t+3*a*a*i*e+3*a*i*i*n+i*i*i*s}function Xf(i,t,e,n,s){let a=1-i;return 3*a*a*(e-t)+6*a*i*(n-e)+3*i*i*(s-n)}function qf(i,t,e,n,s){let a=(i-t)/(s-t);for(let r=0;r<8;r++){let o=yu(a,t,e,n,s)-i;if(Math.abs(o)<1e-10)break;let l=Xf(a,t,e,n,s);if(Math.abs(l)<1e-10)break;a=Math.max(0,Math.min(1,a-o/l))}return a}var di=class{constructor(t,e,n,s){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=Is(e,this.TimeBufferType),this.values=Is(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:Is(t.times,Array),values:Is(t.values,Array)};let s=t.getInterpolation();s!==t.DefaultInterpolation&&(n.interpolation=s),Ur(t.settings)&&(n.settings={inTangents:Is(t.settings.inTangents,Array),outTangents:Is(t.settings.outTangents,Array)})}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new co(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new ho(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new lo(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodBezier(t){let e=new uo(this.times,this.values,this.getValueSize(),t);return this.settings&&(e.inTangents=this.settings.inTangents,e.outTangents=this.settings.outTangents),e}setInterpolation(t){let e;switch(t){case da:e=this.InterpolantFactoryMethodDiscrete;break;case Kr:e=this.InterpolantFactoryMethodLinear;break;case zr:e=this.InterpolantFactoryMethodSmooth;break;case fh:e=this.InterpolantFactoryMethodBezier;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return Ot("KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return da;case this.InterpolantFactoryMethodLinear:return Kr;case this.InterpolantFactoryMethodSmooth:return zr;case this.InterpolantFactoryMethodBezier:return fh}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,s=e.length;n!==s;++n)e[n]+=t;Ur(this.settings)&&(E0(this.settings.inTangents,t),E0(this.settings.outTangents,t))}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,s=e.length;n!==s;++n)e[n]*=t;Ur(this.settings)&&(A0(this.settings.inTangents,t),A0(this.settings.outTangents,t))}return this}trim(t,e){let n=this.times,s=n.length,a=0,r=s-1;for(;a!==s&&n[a]<t;)++a;for(;r!==-1&&n[r]>e;)--r;if(++r,a!==0||r!==s){a>=r&&(r=Math.max(r,1),a=r-1);let o=this.getValueSize();this.times=n.slice(a,r),this.values=this.values.slice(a*o,r*o)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(Ut("KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,s=this.values,a=n.length;a===0&&(Ut("KeyframeTrack: Track is empty.",this),t=!1);let r=null;for(let o=0;o!==a;o++){let l=n[o];if(typeof l=="number"&&isNaN(l)){Ut("KeyframeTrack: Time is not a valid number.",this,o,l),t=!1;break}if(r!==null&&r>l){Ut("KeyframeTrack: Out of order keys.",this,o,l,r),t=!1;break}r=l}if(s!==void 0&&ef(s))for(let o=0,l=s.length;o!==l;++o){let h=s[o];if(isNaN(h)){Ut("KeyframeTrack: Value is not a valid number.",this,o,h),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===zr,a=t.length-1,r=1;for(let o=1;o<a;++o){let l=!1,h=t[o],c=t[o+1];if(h!==c&&(o!==1||h!==t[0]))if(s)l=!0;else{let f=o*n,d=f-n,p=f+n;for(let u=0;u!==n;++u){let y=e[f+u];if(y!==e[d+u]||y!==e[p+u]){l=!0;break}}}if(l){if(o!==r){t[r]=t[o];let f=o*n,d=r*n;for(let p=0;p!==n;++p)e[d+p]=e[f+p]}++r}}if(a>0){t[r]=t[a];for(let o=a*n,l=r*n,h=0;h!==n;++h)e[l+h]=e[o+h];++r}return r!==t.length?(this.times=t.slice(0,r),this.values=e.slice(0,r*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,s=new n(this.name,t,e);return s.createInterpolant=this.createInterpolant,Ur(this.settings)&&(s.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),s}};function E0(i,t){for(let e=0,n=i.length;e!==n;e+=2)i[e]+=t}function A0(i,t){for(let e=0,n=i.length;e!==n;e+=2)i[e]*=t}di.prototype.ValueTypeName="";di.prototype.TimeBufferType=Float32Array;di.prototype.ValueBufferType=Float32Array;di.prototype.DefaultInterpolation=Kr;var Pn=class extends di{constructor(t,e,n){super(t,e,n)}};Pn.prototype.ValueTypeName="bool";Pn.prototype.ValueBufferType=Array;Pn.prototype.DefaultInterpolation=da;Pn.prototype.InterpolantFactoryMethodLinear=void 0;Pn.prototype.InterpolantFactoryMethodSmooth=void 0;var fo=class extends di{constructor(t,e,n,s){super(t,e,n,s)}};fo.prototype.ValueTypeName="color";var po=class extends di{constructor(t,e,n,s){super(t,e,n,s)}};po.prototype.ValueTypeName="number";var mo=class extends Cn{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t,e,n,s){let a=this.resultBuffer,r=this.sampleValues,o=this.valueSize,l=(n-e)/(s-e),h=t*o;for(let c=h+o;h!==c;h+=4)ei.slerpFlat(a,0,r,h-o,r,h,l);return a}},ka=class extends di{constructor(t,e,n,s){super(t,e,n,s)}InterpolantFactoryMethodLinear(t){return new mo(this.times,this.values,this.getValueSize(),t)}};ka.prototype.ValueTypeName="quaternion";ka.prototype.InterpolantFactoryMethodSmooth=void 0;var kn=class extends di{constructor(t,e,n){super(t,e,n)}};kn.prototype.ValueTypeName="string";kn.prototype.ValueBufferType=Array;kn.prototype.DefaultInterpolation=da;kn.prototype.InterpolantFactoryMethodLinear=void 0;kn.prototype.InterpolantFactoryMethodSmooth=void 0;var go=class extends di{constructor(t,e,n,s){super(t,e,n,s)}};go.prototype.ValueTypeName="vector";var yo=class{constructor(t,e,n){let s=this,a=!1,r=0,o=0,l,h=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this._abortController=null,this.itemStart=function(c){o++,a===!1&&s.onStart!==void 0&&s.onStart(c,r,o),a=!0},this.itemEnd=function(c){r++,s.onProgress!==void 0&&s.onProgress(c,r,o),r===o&&(a=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(c){s.onError!==void 0&&s.onError(c)},this.resolveURL=function(c){return c=c.normalize("NFC"),l?l(c):c},this.setURLModifier=function(c){return l=c,this},this.addHandler=function(c,f){return h.push(c,f),this},this.removeHandler=function(c){let f=h.indexOf(c);return f!==-1&&h.splice(f,2),this},this.getHandler=function(c){for(let f=0,d=h.length;f<d;f+=2){let p=h[f],u=h[f+1];if(p.global&&(p.lastIndex=0),p.test(c))return u}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},xu=new yo,xo=class{constructor(t){this.manager=t!==void 0?t:xu,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(t,e){let n=this;return new Promise(function(s,a){n.load(t,s,e,a)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}setPriority(t){return this.priority=t,this}setCache(t){return this.cache=t,this}abort(){return this}};xo.DEFAULT_MATERIAL_NAME="__DEFAULT";var Or=new U,Fr=new ei,Zi=new U,Da=class extends tn{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new ne,this.projectionMatrix=new ne,this.projectionMatrixInverse=new ne,this.coordinateSystem=vi,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorld.decompose(Or,Fr,Zi),Zi.x===1&&Zi.y===1&&Zi.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Or,Fr,Zi.set(1,1,1)).invert()}updateWorldMatrix(t,e,n=!1){let s=super.updateWorldMatrix(t,e,n);return this.matrixWorld.decompose(Or,Fr,Zi),Zi.x===1&&Zi.y===1&&Zi.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Or,Fr,Zi.set(1,1,1)).invert(),s}clone(){return new this.constructor().copy(this)}},Rn=new U,R0=new Jt,I0=new Jt,Qe=class extends Da{constructor(t=50,e=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){let e=.5*this.getFilmHeight()/t;this.fov=jr*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){let t=Math.tan(Hl*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return jr*2*Math.atan(Math.tan(Hl*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,n){Rn.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(Rn.x,Rn.y).multiplyScalar(-t/Rn.z),Rn.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(Rn.x,Rn.y).multiplyScalar(-t/Rn.z)}getViewSize(t,e){return this.getViewBounds(t,R0,I0),e.subVectors(I0,R0)}setViewOffset(t,e,n,s,a,r){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=a,this.view.height=r,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=this.near,e=t*Math.tan(Hl*.5*this.fov)/this.zoom,n=2*e,s=this.aspect*n,a=-.5*s,r=this.view;if(this.view!==null&&this.view.enabled){let l=r.fullWidth,h=r.fullHeight;a+=r.offsetX*s/l,e-=r.offsetY*n/h,s*=r.width/l,n*=r.height/h}let o=this.filmOffset;o!==0&&(a+=t*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(a,a+s,e,e-n,t,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}};var bo=class extends Da{constructor(t=-1,e=1,n=1,s=-1,a=.1,r=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=n,this.bottom=s,this.near=a,this.far=r,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,n,s,a,r){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=a,this.view.height=r,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2,a=n-t,r=n+t,o=s+e,l=s-e;if(this.view!==null&&this.view.enabled){let h=(this.right-this.left)/this.view.fullWidth/this.zoom,c=(this.top-this.bottom)/this.view.fullHeight/this.zoom;a+=h*this.view.offsetX,r=a+h*this.view.width,o-=c*this.view.offsetY,l=o-c*this.view.height}this.projectionMatrix.makeOrthographic(a,r,o,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}};var ss=class extends ii{constructor(){super(),this.isInstancedBufferGeometry=!0,this.type="InstancedBufferGeometry",this.instanceCount=1/0}copy(t){return super.copy(t),this.instanceCount=t.instanceCount,this}toJSON(){let t=super.toJSON();return t.instanceCount=this.instanceCount,t.isInstancedBufferGeometry=!0,t}};var Cs=-90,Ps=1,zs=class extends tn{constructor(t,e,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new Qe(Cs,Ps,t,e);s.layers=this.layers,this.add(s);let a=new Qe(Cs,Ps,t,e);a.layers=this.layers,this.add(a);let r=new Qe(Cs,Ps,t,e);r.layers=this.layers,this.add(r);let o=new Qe(Cs,Ps,t,e);o.layers=this.layers,this.add(o);let l=new Qe(Cs,Ps,t,e);l.layers=this.layers,this.add(l);let h=new Qe(Cs,Ps,t,e);h.layers=this.layers,this.add(h)}updateCoordinateSystem(){let t=this.coordinateSystem,e=this.children.concat(),[n,s,a,r,o,l]=e;for(let h of e)this.remove(h);if(t===vi)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),a.up.set(0,0,-1),a.lookAt(0,1,0),r.up.set(0,0,1),r.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(t===pa)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),a.up.set(0,0,1),a.lookAt(0,1,0),r.up.set(0,0,-1),r.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(let h of e)this.add(h),h.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());let[a,r,o,l,h,c]=this.children,f=t.getRenderTarget(),d=t.getActiveCubeFace(),p=t.getActiveMipmapLevel(),u=t.xr.enabled;t.xr.enabled=!1;let y=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let m=!1;t.isWebGLRenderer===!0?m=t.state.buffers.depth.getReversed():m=t.reversedDepthBuffer,t.setRenderTarget(n,0,s),m&&t.autoClear===!1&&t.clearDepth(),t.render(e,a),t.setRenderTarget(n,1,s),m&&t.autoClear===!1&&t.clearDepth(),t.render(e,r),t.setRenderTarget(n,2,s),m&&t.autoClear===!1&&t.clearDepth(),t.render(e,o),t.setRenderTarget(n,3,s),m&&t.autoClear===!1&&t.clearDepth(),t.render(e,l),t.setRenderTarget(n,4,s),m&&t.autoClear===!1&&t.clearDepth(),t.render(e,h),n.texture.mipmapsAutoUpdate=y,t.setRenderTarget(n,5,s),m&&t.autoClear===!1&&t.clearDepth(),t.render(e,c),t.setRenderTarget(f,d,p),t.xr.enabled=u,n.texture.needsPMREMUpdate=!0}},vo=class extends Qe{constructor(t=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=t,this.perCameraFrustumCulled=!1}};var Kh="\\[\\]\\.:\\/",Yf=new RegExp("["+Kh+"]","g"),jh="[^"+Kh+"]",$f="[^"+Kh.replace("\\.","")+"]",Zf=/((?:WC+[\/:])*)/.source.replace("WC",jh),Jf=/(WCOD+)?/.source.replace("WCOD",$f),Kf=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",jh),jf=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",jh),Qf=new RegExp("^"+Zf+Jf+Kf+jf+"$"),tp=["material","materials","bones","map"],Br=["__proto__","constructor","prototype"],vh=class{constructor(t,e,n){let s=n||fe.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,s)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,a=n.length;s!==a;++s)n[s].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},fe=class i{constructor(t,e,n){this.path=e,this.parsedPath=n||i.parseTrackName(e),this.node=i.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new i.Composite(t,e,n):new i(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(Yf,"")}static parseTrackName(t){let e=Qf.exec(t);if(e===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let a=n.nodeName.substring(s+1);tp.indexOf(a)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=a)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(a){for(let r=0;r<a.length;r++){let o=a[r];if(o.name===e||o.uuid===e)return o;let l=n(o.children);if(l)return l}return null},s=n(t.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let s=0,a=n.length;s!==a;++s)t[e++]=n[s]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let s=0,a=n.length;s!==a;++s)n[s]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let s=0,a=n.length;s!==a;++s)n[s]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let s=0,a=n.length;s!==a;++s)n[s]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,s=e.propertyName,a=e.propertyIndex;if(t||(t=i.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){Ot("PropertyBinding: No target node found for track: "+this.path+".");return}if(Br.includes(n)||Br.includes(e.objectIndex)||Br.includes(s)||Br.includes(a)){Ut("PropertyBinding: Can not bind to unsafe property for track: "+this.path+".");return}if(n){let h=e.objectIndex;switch(n){case"materials":if(!t.material){Ut("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){Ut("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){Ut("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let c=0;c<t.length;c++)if(t[c].name===h){h=c;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){Ut("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){Ut("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){Ut("PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(h!==void 0){if(t[h]===void 0){Ut("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[h]}}let r=t[s];if(r===void 0){let h=e.nodeName;Ut("PropertyBinding: Trying to update property for track: "+h+"."+s+" but it wasn't found.",t);return}let o=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?o=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(o=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(a!==void 0){if(s==="morphTargetInfluences"){if(!t.geometry){Ut("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){Ut("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[a]!==void 0&&(a=t.morphTargetDictionary[a])}if(r[a]===void 0){Ut("PropertyBinding: Trying to update property index for track: "+this.path+" but it wasn't found.",t);return}l=this.BindingType.ArrayElement,this.resolvedProperty=r,this.propertyIndex=a}else r.fromArray!==void 0&&r.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=r):Array.isArray(r)?(l=this.BindingType.EntireArray,this.resolvedProperty=r):this.propertyName=s;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][o]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};fe.Composite=vh;fe.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};fe.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};fe.prototype.GetterByBindingType=[fe.prototype._getValue_direct,fe.prototype._getValue_array,fe.prototype._getValue_arrayElement,fe.prototype._getValue_toArray];fe.prototype.SetterByBindingTypeAndVersioning=[[fe.prototype._setValue_direct,fe.prototype._setValue_direct_setNeedsUpdate,fe.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[fe.prototype._setValue_array,fe.prototype._setValue_array_setNeedsUpdate,fe.prototype._setValue_array_setMatrixWorldNeedsUpdate],[fe.prototype._setValue_arrayElement,fe.prototype._setValue_arrayElement_setNeedsUpdate,fe.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[fe.prototype._setValue_fromArray,fe.prototype._setValue_fromArray_setNeedsUpdate,fe.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var fb=new Float32Array(1);var sc=class sc{constructor(t,e,n,s){this.elements=[1,0,0,1],t!==void 0&&this.set(t,e,n,s)}identity(){return this.set(1,0,0,1),this}fromArray(t,e=0){for(let n=0;n<4;n++)this.elements[n]=t[n+e];return this}set(t,e,n,s){let a=this.elements;return a[0]=t,a[2]=e,a[1]=n,a[3]=s,this}};sc.prototype.isMatrix2=!0;var _h=sc;function Qh(i,t,e,n){let s=ep(n);switch(e){case zh:return i*t;case Gh:return i*t/s.components*s.byteLength;case Eo:return i*t/s.components*s.byteLength;case Nn:return i*t*2/s.components*s.byteLength;case Ao:return i*t*2/s.components*s.byteLength;case Hh:return i*t*3/s.components*s.byteLength;case Gi:return i*t*4/s.components*s.byteLength;case Ro:return i*t*4/s.components*s.byteLength;case za:case Ha:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case Ga:case Va:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case Co:case ko:return Math.max(i,16)*Math.max(t,8)/4;case Io:case Po:return Math.max(i,8)*Math.max(t,8)/2;case Do:case Lo:case Uo:case Oo:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case No:case Wa:case Fo:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case Bo:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case zo:return Math.floor((i+4)/5)*Math.floor((t+3)/4)*16;case Ho:return Math.floor((i+4)/5)*Math.floor((t+4)/5)*16;case Go:return Math.floor((i+5)/6)*Math.floor((t+4)/5)*16;case Vo:return Math.floor((i+5)/6)*Math.floor((t+5)/6)*16;case Wo:return Math.floor((i+7)/8)*Math.floor((t+4)/5)*16;case Xo:return Math.floor((i+7)/8)*Math.floor((t+5)/6)*16;case qo:return Math.floor((i+7)/8)*Math.floor((t+7)/8)*16;case Yo:return Math.floor((i+9)/10)*Math.floor((t+4)/5)*16;case $o:return Math.floor((i+9)/10)*Math.floor((t+5)/6)*16;case Zo:return Math.floor((i+9)/10)*Math.floor((t+7)/8)*16;case Jo:return Math.floor((i+9)/10)*Math.floor((t+9)/10)*16;case Ko:return Math.floor((i+11)/12)*Math.floor((t+9)/10)*16;case jo:return Math.floor((i+11)/12)*Math.floor((t+11)/12)*16;case Qo:case tl:case el:return Math.ceil(i/4)*Math.ceil(t/4)*16;case il:case nl:return Math.ceil(i/4)*Math.ceil(t/4)*8;case Xa:case sl:return Math.ceil(i/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function ep(i){switch(i){case fi:case Uh:return{byteLength:1,components:1};case Ws:case Oh:case Hi:return{byteLength:2,components:1};case So:case To:return{byteLength:2,components:4};case zi:case wo:case Ei:return{byteLength:4,components:1};case Fh:case Bh:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${i}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"188"}}));typeof window<"u"&&(window.__THREE__?Ot("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="188");function zu(){let i=null,t=!1,e=null,n=null;function s(a,r){n=i.requestAnimationFrame(s),e(a,r)}return{start:function(){t!==!0&&e!==null&&i!==null&&(n=i.requestAnimationFrame(s),t=!0)},stop:function(){i!==null&&i.cancelAnimationFrame(n),t=!1},setAnimationLoop:function(a){e=a},setContext:function(a){i=a}}}function np(i){let t=new WeakMap;function e(l,h){let c=l.array,f=l.usage,d=c.byteLength,p=i.createBuffer();i.bindBuffer(h,p),i.bufferData(h,c,f),l.onUploadCallback();let u;if(c instanceof Float32Array)u=i.FLOAT;else if(typeof Float16Array<"u"&&c instanceof Float16Array)u=i.HALF_FLOAT;else if(c instanceof Uint16Array)u=i.UNSIGNED_SHORT;else if(c instanceof Int16Array)u=i.SHORT;else if(c instanceof Uint32Array)u=i.UNSIGNED_INT;else if(c instanceof Int32Array)u=i.INT;else if(c instanceof Int8Array)u=i.BYTE;else if(c instanceof Uint8Array)u=i.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)u=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:p,type:u,bytesPerElement:c.BYTES_PER_ELEMENT,version:l.version,size:d}}function n(l,h,c){let f=h.array,d=h.updateRanges;if(i.bindBuffer(c,l),d.length===0)i.bufferSubData(c,0,f);else{d.sort(s);let p=0;for(let u=1;u<d.length;u++){let y=d[p],m=d[u];m.start<=y.start+y.count+1?y.count=Math.max(y.count,m.start+m.count-y.start):(++p,d[p]=m)}d.length=p+1;for(let u=0,y=d.length;u<y;u++){let m=d[u];i.bufferSubData(c,m.start*f.BYTES_PER_ELEMENT,f,m.start,m.count)}h.clearUpdateRanges()}h.onUploadCallback()}function s(l,h){return l.start-h.start}function a(l){return l.isInterleavedBufferAttribute&&(l=l.data),t.get(l)}function r(l){l.isInterleavedBufferAttribute&&(l=l.data);let h=t.get(l);h&&(i.deleteBuffer(h.buffer),t.delete(l))}function o(l,h){if(l.isInterleavedBufferAttribute&&(l=l.data),l.isGLBufferAttribute){let f=t.get(l);(!f||f.version<l.version)&&t.set(l,{buffer:l.buffer,type:l.type,bytesPerElement:l.elementSize,version:l.version});return}let c=t.get(l);if(c===void 0)t.set(l,e(l,h));else if(c.version<l.version){if(c.size!==l.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,l,h),c.version=l.version}}return{get:a,remove:r,update:o}}var sp=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,ap=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,rp=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,op=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,lp=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,hp=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,cp=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	#if defined( STANDARD )
		reflectedLight.indirectDiffuse *= computeMultiBounceOcclusion( ambientOcclusion, material.diffuseContribution );
	#else
		reflectedLight.indirectDiffuse *= ambientOcclusion;
	#endif
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= computeSpecularOcclusion( saturate( dot( geometryClearcoatNormal, geometryViewDir ) ), ambientOcclusion, material.clearcoatRoughness );
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		float specularOcclusion = computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
		reflectedLight.indirectSpecular *= computeMultiBounceOcclusion( specularOcclusion, material.specularColorBlended );
	#endif
#endif`,up=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,dp=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,fp=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,pp=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,mp=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,gp=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,yp=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,xp=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,bp=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,vp=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,_p=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Mp=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,wp=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,Sp=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,Tp=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,Ep=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,Ap=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,Rp=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,Ip=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Cp=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Pp=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,kp=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Dp="gl_FragColor = linearToOutputTexel( gl_FragColor );",Lp=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Np=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,Up=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,Op=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,Fp=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Bp=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,zp=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Hp=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Gp=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Vp=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Wp=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( textureLod( gradientMap, coord, 0.0 ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,Xp=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,qp=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Yp=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,$p=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
	vec3 getHemisphereLightRadiance( const in HemisphereLight hemiLight, const in vec3 radianceVec, const in float roughness ) {
		float alpha = pow2( roughness );
		float t = 2.0 * alpha / ( 1.0 + alpha );
		float dotRL = dot( radianceVec, hemiLight.direction );
		float pixelHalfWidth = 0.5 * length( vec2( dFdx( dotRL ), dFdy( dotRL ) ) );
		float lobeWidth2 = pow2( t ) * ( 1.0 - pow2( dotRL ) );
		float upper = sqrt( pow2( dotRL + pixelHalfWidth ) + lobeWidth2 );
		float lower = sqrt( pow2( dotRL - pixelHalfWidth ) + lobeWidth2 );
		float hemiSpecularWeight = saturate( dotRL / max( upper + lower, 2e-4 ) + 0.5 );
		return mix( hemiLight.groundColor, hemiLight.skyColor, hemiSpecularWeight ) * RECIPROCAL_PI;
	}
#endif
vec3 getIndirectLightRadiance( const in vec3 lookupVec, const in vec3 lookupNormal, const in float roughness ) {
	vec3 radiance = getAmbientLightIrradiance( ambientLightColor ) * RECIPROCAL_PI;
	#if ( NUM_HEMI_LIGHTS > 0 )
		vec3 radianceVec = normalize( mix( lookupVec, lookupNormal, pow4( roughness ) ) );
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			radiance += getHemisphereLightRadiance( hemisphereLights[ i ], radianceVec, roughness );
		}
		#pragma unroll_loop_end
	#endif
	return radiance;
}
#include <lightprobes_pars_fragment>`,Zp=`#ifdef USE_ANISOTROPY
	vec3 getAnisotropyBentNormal( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
		vec3 bentNormal = cross( bitangent, viewDir );
		bentNormal = normalize( cross( bentNormal, bitangent ) );
		return normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
	}
#endif
#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				return getIBLRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					return getIBLRetroRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,Jp=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Kp=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,jp=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Qp=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,tm=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,em=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = textureLod( dfgLUT, vec2( roughness, dotNV ), 0.0 ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = textureLod( ltc_1, uv, 0.0 );
		vec4 t2 = textureLod( ltc_2, uv, 0.0 );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = textureLod( ltc_1, uvClearcoat, 0.0 );
			vec4 t2Clearcoat = textureLod( ltc_2, uvClearcoat, 0.0 );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 indirectSpecular = radiance * ( singleScattering + multiScattering );
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}
vec3 computeMultiBounceOcclusion( const in float visibility, const in vec3 albedo ) {
	vec3 a = 2.0404 * albedo - 0.3324;
	vec3 b = - 4.7951 * albedo + 0.6417;
	vec3 c = 2.7552 * albedo + 0.6903;
	return max( vec3( visibility ), ( ( visibility * a + b ) * visibility + c ) * visibility );
}`,im=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = textureLod( dfgLUT, vec2( material.roughness, dotNVms ), 0.0 ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal ) * probesIntensity[ i ];
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 radianceNormal = getAnisotropyBentNormal( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 radianceNormal = geometryNormal;
	#endif
	vec3 radiance = getIndirectLightRadiance( reflect( - geometryViewDir, radianceNormal ), radianceNormal, material.roughness );
	#ifdef USE_RETROREFLECTION
		radiance = mix( radiance, getIndirectLightRadiance( geometryViewDir, radianceNormal, material.roughness ), saturate( material.retroreflectivity ) );
	#endif
	vec3 clearcoatRadiance = vec3( 0.0 );
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIndirectLightRadiance( reflect( - geometryViewDir, geometryClearcoatNormal ), geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,nm=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			irradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,sm=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,am=`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
uniform float probesIntensity[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5 * step( 1.5, probesResolution );
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ), 0.0 );
	vec4 s1 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s2 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s3 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s4 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s5 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s6 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,rm=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,om=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,lm=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,hm=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,cm=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,um=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,dm=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,fm=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,pm=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,mm=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,gm=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,ym=`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,xm=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,bm=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,vm=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,_m=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,Mm=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,wm=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Sm=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Tm=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,Em=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,Am=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Rm=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Im=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Cm=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Pm=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,km=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,Dm=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Lm=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Nm=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Um=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Om=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Fm=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Bm=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = textureLod( shadowMap, shadowCoord.xy, 0.0 ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = textureLod( shadowMap, shadowCoord.xy, 0.0 ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureLod( shadowMap, bd3D, 0.0 ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,zm=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,Hm=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,Gm=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,Vm=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Wm=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,Xm=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,qm=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,Ym=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,$m=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Zm=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Jm=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,Km=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,jm=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,Qm=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,tg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,eg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,ig=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,ng=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,sg=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,ag=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,rg=`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
#ifndef ENVMAP_TYPE_PMREM
vec3 cubeDirection( int axis, float side, vec2 uv ) {
	vec3 d = vec3( 2.0 * uv - 1.0, side );
	return axis == 0 ? d.zxy : axis == 1 ? d.yzx : d;
}
vec4 sampleBlurred( vec3 direction ) {
	vec3 a = abs( direction );
	int axis = a.x > a.z && a.x > a.y ? 0 : a.z > a.y ? 2 : 1;
	vec3 d = direction / max( max( a.x, a.y ), a.z );
	float side = d[ axis ];
	vec2 uv = 0.5 * ( axis == 0 ? d.yz : axis == 1 ? d.zx : d.xy ) + 0.5;
	float size = float( textureSize( envMap, 0 ).x );
	vec2 p = uv * size - 0.5;
	vec2 i = floor( p );
	vec2 f = p - i;
	vec2 s1 = ( 1.0 + f * ( 3.0 + f * ( 3.0 - 2.0 * f ) ) ) / 6.0;
	vec2 s0 = 1.0 - s1;
	vec2 q = 1.0 - f;
	vec2 t0 = ( i + 0.5 - q * q * q / ( 6.0 * s0 ) ) / size;
	vec2 t1 = ( i + 1.5 + f * f * f / ( 6.0 * s1 ) ) / size;
	return mix(
		mix( textureCube( envMap, cubeDirection( axis, side, t0 ) ), textureCube( envMap, cubeDirection( axis, side, vec2( t1.x, t0.y ) ) ), s1.x ),
		mix( textureCube( envMap, cubeDirection( axis, side, vec2( t0.x, t1.y ) ) ), textureCube( envMap, cubeDirection( axis, side, t1 ) ), s1.x ),
		s1.y
	);
}
#endif
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec3 direction = backgroundRotation * vWorldDirection;
		vec4 texColor;
		if ( backgroundBlurriness > 0.0 ) {
			texColor = sampleBlurred( direction );
		} else {
			texColor = textureCube( envMap, direction );
		}
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,og=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,lg=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,hg=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,cg=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,ug=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,dg=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,fg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,pg=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,mg=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,gg=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,yg=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,xg=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,bg=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,vg=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,_g=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,Mg=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,wg=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,Sg=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,Tg=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Eg=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Ag=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,Rg=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Ig=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Cg=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Pg=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,kg=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Dg=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Lg=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Ng=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Ug=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,qt={alphahash_fragment:sp,alphahash_pars_fragment:ap,alphamap_fragment:rp,alphamap_pars_fragment:op,alphatest_fragment:lp,alphatest_pars_fragment:hp,aomap_fragment:cp,aomap_pars_fragment:up,batching_pars_vertex:dp,batching_vertex:fp,begin_vertex:pp,beginnormal_vertex:mp,bsdfs:gp,iridescence_fragment:yp,bumpmap_pars_fragment:xp,clipping_planes_fragment:bp,clipping_planes_pars_fragment:vp,clipping_planes_pars_vertex:_p,clipping_planes_vertex:Mp,color_fragment:wp,color_pars_fragment:Sp,color_pars_vertex:Tp,color_vertex:Ep,common:Ap,defaultnormal_vertex:Rp,displacementmap_pars_vertex:Ip,displacementmap_vertex:Cp,emissivemap_fragment:Pp,emissivemap_pars_fragment:kp,colorspace_fragment:Dp,colorspace_pars_fragment:Lp,envmap_fragment:Np,envmap_common_pars_fragment:Up,envmap_pars_fragment:Op,envmap_pars_vertex:Fp,envmap_physical_pars_fragment:Zp,envmap_vertex:Bp,fog_vertex:zp,fog_pars_vertex:Hp,fog_fragment:Gp,fog_pars_fragment:Vp,gradientmap_pars_fragment:Wp,lightmap_pars_fragment:Xp,lights_lambert_fragment:qp,lights_lambert_pars_fragment:Yp,lights_pars_begin:$p,lights_toon_fragment:Jp,lights_toon_pars_fragment:Kp,lights_phong_fragment:jp,lights_phong_pars_fragment:Qp,lights_physical_fragment:tm,lights_physical_pars_fragment:em,lights_fragment_begin:im,lights_fragment_maps:nm,lights_fragment_end:sm,lightprobes_pars_fragment:am,logdepthbuf_fragment:rm,logdepthbuf_pars_fragment:om,logdepthbuf_pars_vertex:lm,logdepthbuf_vertex:hm,map_fragment:cm,map_pars_fragment:um,map_particle_fragment:dm,map_particle_pars_fragment:fm,metalnessmap_fragment:pm,metalnessmap_pars_fragment:mm,morphinstance_vertex:gm,morphcolor_vertex:ym,morphnormal_vertex:xm,morphtarget_pars_vertex:bm,morphtarget_vertex:vm,normal_fragment_begin:_m,normal_fragment_maps:Mm,normal_pars_fragment:wm,normal_pars_vertex:Sm,normal_vertex:Tm,normalmap_pars_fragment:Em,clearcoat_normal_fragment_begin:Am,clearcoat_normal_fragment_maps:Rm,clearcoat_pars_fragment:Im,iridescence_pars_fragment:Cm,opaque_fragment:Pm,packing:km,premultiplied_alpha_fragment:Dm,project_vertex:Lm,dithering_fragment:Nm,dithering_pars_fragment:Um,roughnessmap_fragment:Om,roughnessmap_pars_fragment:Fm,shadowmap_pars_fragment:Bm,shadowmap_pars_vertex:zm,shadowmap_vertex:Hm,shadowmask_pars_fragment:Gm,skinbase_vertex:Vm,skinning_pars_vertex:Wm,skinning_vertex:Xm,skinnormal_vertex:qm,specularmap_fragment:Ym,specularmap_pars_fragment:$m,tonemapping_fragment:Zm,tonemapping_pars_fragment:Jm,transmission_fragment:Km,transmission_pars_fragment:jm,uv_pars_fragment:Qm,uv_pars_vertex:tg,uv_vertex:eg,worldpos_vertex:ig,background_vert:ng,background_frag:sg,backgroundCube_vert:ag,backgroundCube_frag:rg,cube_vert:og,cube_frag:lg,depth_vert:hg,depth_frag:cg,distance_vert:ug,distance_frag:dg,equirect_vert:fg,equirect_frag:pg,linedashed_vert:mg,linedashed_frag:gg,meshbasic_vert:yg,meshbasic_frag:xg,meshlambert_vert:bg,meshlambert_frag:vg,meshmatcap_vert:_g,meshmatcap_frag:Mg,meshnormal_vert:wg,meshnormal_frag:Sg,meshphong_vert:Tg,meshphong_frag:Eg,meshphysical_vert:Ag,meshphysical_frag:Rg,meshtoon_vert:Ig,meshtoon_frag:Cg,points_vert:Pg,points_frag:kg,shadow_vert:Dg,shadow_frag:Lg,sprite_vert:Ng,sprite_frag:Ug},Za=class extends ui{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;let n={width:t,height:t,depth:1},s=[n,n,n,n,n,n];this.texture=new Ma(s),this._setTextureOptions(e),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},s=new Fs(5,5,5),a=new en({name:"CubemapFromEquirect",uniforms:hs(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:ni,blending:as});a.uniforms.tEquirect.value=e;let r=new ye(s,a),o=e.minFilter;return e.minFilter===bn&&(e.minFilter=Pe),new zs(1,10,this).update(t,r),e.minFilter=o,r.geometry.dispose(),r.material.dispose(),this}clear(t,e=!0,n=!0,s=!0){let a=t.getRenderTarget();for(let r=0;r<6;r++)t.setRenderTarget(this,r),t.clear(e,n,s);t.setRenderTarget(a)}},ll=class{constructor(t,e){this._renderer=t,this._name=e,this._cubeCamera=new zs(1,10,null),this._boxMesh=new ye(new Fs(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null}fromTexture(t,e){let n;return t.mapping===xn||t.mapping===Ln?(this._cubemapMaterial===null&&(this._cubemapMaterial=vu(this._name)),n=this._cubemapMaterial,n.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=bu(this._name)),n=this._equirectMaterial),n.uniforms.envMap.value=t,this.render(e,0,n),e}render(t,e,n){let s=this._boxMesh,a=this._cubeCamera;s.material=n,a.renderTarget=t,a.activeMipmapLevel=e;let r=t.width>>e;t.viewport.set(0,0,r,r),a.update(this._renderer,s),t.viewport.set(0,0,t.width,t.height)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=vu(this._name),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=bu(this._name),this._compileMaterial(this._equirectMaterial))}dispose(){this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._boxMesh.geometry.dispose()}_compileMaterial(t){this._boxMesh.material=t,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}};function hl(i,t,e){return new Za(i,{minFilter:bn,generateMipmaps:t,type:Hi,colorSpace:Qn,depthBuffer:e})}function qs(i,t,e){return new en({name:i,uniforms:t,vertexShader:qt.cube_vert,fragmentShader:e,side:ni,blending:as,depthTest:!1,depthWrite:!1})}function bu(i){return qs(i+"EquirectangularToCubemap",{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function vu(i){return qs(i+"CubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureLod( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ), 0.0 ).rgb, 1.0 );

		}
	`)}var Og=256,_u=256,Fg=512,oc=class{constructor(t){this._cubeMapGenerator=new ll(t,"BackgroundBlur"),this._sourceTarget=null,this._blurMaterial=null}fromTexture(t,e,n=null){let s=e*9-1,a=(s<0?Math.max(s+1,0):Math.pow(2,s))/64,r=Math.min(Math.max(al(6/a),16),Og),o=Math.min(2*r,_u),l=2/o,h=2/r,c=Math.max(Math.sqrt(Math.max(a*a-h*h/3-l*l/6,0)),.25*h);n!==null&&n.width!==r&&(n.dispose(),n=null),n===null&&(n=hl(r,!1,!1),n.texture.minFilter=Pe);let f=this._getSourceTarget(t);this._blurMaterial===null&&(this._blurMaterial=Bg());let d=this._blurMaterial.uniforms;return d.envMap.value=f.texture,d.falloff.value=-.5/(c*c),d.level.value=Math.log2(f.width/o),d.sourceSize.value=o,d.radius.value=r>16?Math.ceil(4*c/l):0,this._cubeMapGenerator.render(n,0,this._blurMaterial),n}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._cubeMapGenerator.dispose()}_getSourceTarget(t){let e=t.image,s=t.mapping===xn||t.mapping===Ln?e[0].width||e[0].image.width:e.width/8,a=Math.min(Math.max(al(s),_u),Fg);return this._sourceTarget!==null&&this._sourceTarget.width!==a&&(this._sourceTarget.dispose(),this._sourceTarget=null),this._sourceTarget===null&&(this._sourceTarget=hl(a,!0,!1)),this._cubeMapGenerator.fromTexture(t,this._sourceTarget),this._sourceTarget}};function Bg(){return qs("BackgroundBlur",{envMap:{value:null},falloff:{value:0},level:{value:0},sourceSize:{value:0},radius:{value:0}},`

		#include <common>

		uniform samplerCube envMap;
		uniform float falloff;
		uniform float level;
		uniform int sourceSize;
		uniform int radius;

		varying vec3 vWorldDirection;

		// The texels of a cube map get smaller towards the edges of a face.
		// Taps read a coarser level there, so that they do not skip texels.
		vec3 sampleSource( vec3 tap ) {

			vec3 a = abs( tap );

			float m = max( a.x, max( a.y, a.z ) );

			return textureLod( envMap, tap, m < 1.0 ? level - 2.0 * log2( m ) : level ).rgb;

		}

		void main() {

			vec3 direction = normalize( vWorldDirection );
			float spacing = 2.0 / float( sourceSize );
			vec3 color = vec3( 0.0 );
			float weightSum = 0.0;

			if ( radius > 0 ) {

				vec3 up = abs( direction.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
				vec3 tangent = normalize( cross( up, direction ) );
				vec3 bitangent = cross( direction, tangent );

				// Weight tangent-plane taps by angular Gaussian and solid angle.
				// Uniform bounds prevent loop unrolling.
				int radius2 = radius * radius;

				for ( int i = - radius; i <= radius; i ++ ) {

					int jMax = int( sqrt( float( radius2 - i * i ) + 0.5 ) );
					float ox = float( i ) * spacing;
					vec3 row = direction + ox * tangent;

					for ( int j = 0; j <= jMax; j ++ ) {

						float oy = float( j ) * spacing;
						float r2 = ox * ox + oy * oy;
						float theta = atan( sqrt( r2 ) );
						float invR = inversesqrt( 1.0 + r2 );
						float weight = exp( falloff * theta * theta ) * invR * invR * invR;
						vec3 dy = oy * bitangent;

						color += weight * sampleSource( row + dy );
						weightSum += weight;

						// Mirrored taps share Gaussian and solid angle weights.
						if ( j > 0 ) {

							color += weight * sampleSource( row - dy );
							weightSum += weight;

						}

					}

				}

			} else {

				// Wide blurs pair every texel of the source with its antipode.
				for ( int axis = 0; axis < 3; axis ++ ) {

					for ( int y = 0; y < sourceSize; y ++ ) {

						for ( int x = 0; x < sourceSize; x ++ ) {

							vec2 st = ( vec2( float( x ), float( y ) ) + 0.5 ) * spacing - 1.0;

							vec3 d = axis == 0 ? vec3( 1.0, st ) : axis == 1 ? vec3( st.x, 1.0, st.y ) : vec3( st, 1.0 );
							float r2 = dot( d, d );
							float solidAngle = inversesqrt( r2 * r2 * r2 );
							float theta = acos( clamp( dot( direction, d * inversesqrt( r2 ) ), - 1.0, 1.0 ) );
							float weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, d, level ).rgb;
							weightSum += weight;

							theta = PI - theta;
							weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, - d, level ).rgb;
							weightSum += weight;

						}

					}

				}

			}

			gl_FragColor = vec4( color / weightSum, 1.0 );

		}
	`)}var vt={common:{diffuse:{value:new zt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Bt},alphaMap:{value:null},alphaMapTransform:{value:new Bt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Bt}},envmap:{envMap:{value:null},envMapRotation:{value:new Bt},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Bt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Bt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Bt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Bt},normalScale:{value:new Jt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Bt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Bt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Bt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Bt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new zt(16777215)}},lights:{ambientLightColor:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]},probesIntensity:{value:[]}},points:{diffuse:{value:new zt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Bt},alphaTest:{value:0},uvTransform:{value:new Bt}},sprite:{diffuse:{value:new zt(16777215)},opacity:{value:1},center:{value:new Jt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Bt},alphaMap:{value:null},alphaMapTransform:{value:new Bt},alphaTest:{value:0}}},an={basic:{uniforms:Je([vt.common,vt.specularmap,vt.envmap,vt.aomap,vt.lightmap,vt.fog]),vertexShader:qt.meshbasic_vert,fragmentShader:qt.meshbasic_frag},lambert:{uniforms:Je([vt.common,vt.specularmap,vt.envmap,vt.aomap,vt.lightmap,vt.emissivemap,vt.bumpmap,vt.normalmap,vt.displacementmap,vt.fog,vt.lights,{emissive:{value:new zt(0)},envMapIntensity:{value:1}}]),vertexShader:qt.meshlambert_vert,fragmentShader:qt.meshlambert_frag},phong:{uniforms:Je([vt.common,vt.specularmap,vt.envmap,vt.aomap,vt.lightmap,vt.emissivemap,vt.bumpmap,vt.normalmap,vt.displacementmap,vt.fog,vt.lights,{emissive:{value:new zt(0)},specular:{value:new zt(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:qt.meshphong_vert,fragmentShader:qt.meshphong_frag},standard:{uniforms:Je([vt.common,vt.envmap,vt.aomap,vt.lightmap,vt.emissivemap,vt.bumpmap,vt.normalmap,vt.displacementmap,vt.roughnessmap,vt.metalnessmap,vt.fog,vt.lights,{emissive:{value:new zt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:qt.meshphysical_vert,fragmentShader:qt.meshphysical_frag},toon:{uniforms:Je([vt.common,vt.aomap,vt.lightmap,vt.emissivemap,vt.bumpmap,vt.normalmap,vt.displacementmap,vt.gradientmap,vt.fog,vt.lights,{emissive:{value:new zt(0)}}]),vertexShader:qt.meshtoon_vert,fragmentShader:qt.meshtoon_frag},matcap:{uniforms:Je([vt.common,vt.bumpmap,vt.normalmap,vt.displacementmap,vt.fog,{matcap:{value:null}}]),vertexShader:qt.meshmatcap_vert,fragmentShader:qt.meshmatcap_frag},points:{uniforms:Je([vt.points,vt.fog]),vertexShader:qt.points_vert,fragmentShader:qt.points_frag},dashed:{uniforms:Je([vt.common,vt.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:qt.linedashed_vert,fragmentShader:qt.linedashed_frag},depth:{uniforms:Je([vt.common,vt.displacementmap]),vertexShader:qt.depth_vert,fragmentShader:qt.depth_frag},normal:{uniforms:Je([vt.common,vt.bumpmap,vt.normalmap,vt.displacementmap,{opacity:{value:1}}]),vertexShader:qt.meshnormal_vert,fragmentShader:qt.meshnormal_frag},sprite:{uniforms:Je([vt.sprite,vt.fog]),vertexShader:qt.sprite_vert,fragmentShader:qt.sprite_frag},background:{uniforms:{uvTransform:{value:new Bt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:qt.background_vert,fragmentShader:qt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Bt}},vertexShader:qt.backgroundCube_vert,fragmentShader:qt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:qt.cube_vert,fragmentShader:qt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:qt.equirect_vert,fragmentShader:qt.equirect_frag},distance:{uniforms:Je([vt.common,vt.displacementmap,{referencePosition:{value:new U},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:qt.distance_vert,fragmentShader:qt.distance_frag},shadow:{uniforms:Je([vt.lights,vt.fog,{color:{value:new zt(0)},opacity:{value:1}}]),vertexShader:qt.shadow_vert,fragmentShader:qt.shadow_frag}};an.physical={uniforms:Je([an.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Bt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Bt},clearcoatNormalScale:{value:new Jt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Bt},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Bt},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Bt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Bt},sheen:{value:0},sheenColor:{value:new zt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Bt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Bt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Bt},transmissionSamplerSize:{value:new Jt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Bt},attenuationDistance:{value:0},attenuationColor:{value:new zt(0)},specularColor:{value:new zt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Bt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Bt},anisotropyVector:{value:new Jt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Bt}}]),vertexShader:qt.meshphysical_vert,fragmentShader:qt.meshphysical_frag};var rl={r:0,b:0,g:0},zg=new ne,Hu=new Bt;Hu.set(-1,0,0,0,1,0,0,0,1);function Hg(i,t,e,n,s,a){let r=new zt(0),o=s===!0?0:1,l,h,c=null,f=0,d=null,p=new WeakMap,u=null;function y(w){let v=w.isScene===!0?w.background:null;if(v&&v.isTexture){let x=v.mapping;(x===xn||x===Ln||x===Fa||x===Ba)&&w.backgroundBlurriness>0&&v.isPMREMTexture===!1?v=m(w):v=t.get(v)}return v}function m(w){let v=w.background,x=p.get(w);x===void 0&&(x={texture:null,version:0,blurriness:0,renderTarget:null,onTextureDispose:function(){x.texture.removeEventListener("dispose",x.onTextureDispose),x.texture=null,x.renderTarget.dispose(),x.renderTarget=null}},p.set(w,x));let T=w.backgroundBlurriness;if(x.texture!==v||x.version!==v.pmremVersion||x.blurriness!==T){let C=v.image;if(!(C&&(v.isCubeTexture===!0?C.length===6&&C.includes(void 0)===!1:C.height>0)))return null;u===null&&(u=new oc(i)),x.renderTarget=u.fromTexture(v,T,x.renderTarget),x.texture!==v&&(x.texture!==null&&x.texture.removeEventListener("dispose",x.onTextureDispose),v.addEventListener("dispose",x.onTextureDispose),x.texture=v),x.version=v.pmremVersion,x.blurriness=T}return x.renderTarget.texture}function g(w){let v=!1,x=y(w);x===null?E(r,o):x&&x.isColor&&(E(x,1),v=!0);let T=i.xr.getEnvironmentBlendMode();T==="additive"?e.buffers.color.setClear(0,0,0,1,a):T==="alpha-blend"&&e.buffers.color.setClear(0,0,0,0,a),(i.autoClear||v)&&(e.buffers.depth.setTest(!0),e.buffers.depth.setMask(!0),e.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function M(w,v){let x=y(v);x&&x.isCubeTexture?(h===void 0&&(h=new ye(new Fs(1,1,1),new en({name:"BackgroundCubeMaterial",uniforms:hs(an.backgroundCube.uniforms),vertexShader:an.backgroundCube.vertexShader,fragmentShader:an.backgroundCube.fragmentShader,side:ni,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),h.geometry.deleteAttribute("normal"),h.geometry.deleteAttribute("uv"),h.onBeforeRender=function(T,C,R){this.matrixWorld.copyPosition(R.matrixWorld)},Object.defineProperty(h.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),n.update(h)),h.material.uniforms.envMap.value=x,h.material.uniforms.backgroundBlurriness.value=v.backgroundBlurriness,h.material.uniforms.backgroundIntensity.value=v.backgroundIntensity,h.material.uniforms.backgroundRotation.value.setFromMatrix4(zg.makeRotationFromEuler(v.backgroundRotation)).transpose(),x.isRenderTargetTexture===!1&&h.material.uniforms.backgroundRotation.value.premultiply(Hu),h.material.toneMapped=jt.getTransfer(x.colorSpace)!==ae,(c!==x||f!==x.version||d!==i.toneMapping)&&(h.material.needsUpdate=!0,c=x,f=x.version,d=i.toneMapping),h.layers.enableAll(),w.unshift(h,h.geometry,h.material,0,0,null)):x&&x.isTexture&&(l===void 0&&(l=new ye(new Mi(2,2),new en({name:"BackgroundMaterial",uniforms:hs(an.background.uniforms),vertexShader:an.background.vertexShader,fragmentShader:an.background.fragmentShader,side:Dn,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),n.update(l)),l.material.uniforms.t2D.value=x,l.material.uniforms.backgroundIntensity.value=v.backgroundIntensity,l.material.toneMapped=jt.getTransfer(x.colorSpace)!==ae,x.matrixAutoUpdate===!0&&x.updateMatrix(),l.material.uniforms.uvTransform.value.copy(x.matrix),(c!==x||f!==x.version||d!==i.toneMapping)&&(l.material.needsUpdate=!0,c=x,f=x.version,d=i.toneMapping),l.layers.enableAll(),w.unshift(l,l.geometry,l.material,0,0,null))}function E(w,v){w.getRGB(rl,Jh(i)),e.buffers.color.setClear(rl.r,rl.g,rl.b,v,a)}function b(){h!==void 0&&(h.geometry.dispose(),h.material.dispose(),h=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),p=new WeakMap,u!==null&&(u.dispose(),u=null)}return{getClearColor:function(){return r},setClearColor:function(w,v=1){r.set(w),o=v,E(r,o)},getClearAlpha:function(){return o},setClearAlpha:function(w){o=w,E(r,o)},render:g,addToRenderList:M,dispose:b}}function Gg(i,t){let e=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=d(null),a=s,r=!1;function o(N,z,L,H,W){let K=!1,G=f(N,H,L,z);a!==G&&(a=G,h(a.object)),K=p(N,H,L,W),K&&u(N,H,L,W),W!==null&&t.update(W,i.ELEMENT_ARRAY_BUFFER),(K||r)&&(r=!1,b(N,z,L,H),W!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,t.get(W).buffer))}function l(){return i.createVertexArray()}function h(N){return i.bindVertexArray(N)}function c(N){return i.deleteVertexArray(N)}function f(N,z,L,H){let W=H.wireframe===!0,K=n[z.id];K===void 0&&(K={},n[z.id]=K);let G=N.isInstancedMesh===!0?N.id:0,j=K[G];j===void 0&&(j={},K[G]=j);let X=j[L.id];X===void 0&&(X={},j[L.id]=X);let Q=X[W];return Q===void 0&&(Q=d(l()),X[W]=Q),Q}function d(N){let z=[],L=[],H=[];for(let W=0;W<e;W++)z[W]=0,L[W]=0,H[W]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:z,enabledAttributes:L,attributeDivisors:H,object:N,attributes:{},index:null}}function p(N,z,L,H){let W=a.attributes,K=z.attributes,G=0,j=L.getAttributes();for(let X in j)if(j[X].location>=0){let _t=W[X],tt=K[X];if(tt===void 0&&(X==="instanceMatrix"&&N.instanceMatrix&&(tt=N.instanceMatrix),X==="instanceColor"&&N.instanceColor&&(tt=N.instanceColor)),_t===void 0||_t.attribute!==tt||tt&&_t.data!==tt.data)return!0;G++}return a.attributesNum!==G||a.index!==H}function u(N,z,L,H){let W={},K=z.attributes,G=0,j=L.getAttributes();for(let X in j)if(j[X].location>=0){let _t=K[X];_t===void 0&&(X==="instanceMatrix"&&N.instanceMatrix&&(_t=N.instanceMatrix),X==="instanceColor"&&N.instanceColor&&(_t=N.instanceColor));let tt={};tt.attribute=_t,_t&&_t.data&&(tt.data=_t.data),W[X]=tt,G++}a.attributes=W,a.attributesNum=G,a.index=H}function y(){let N=a.newAttributes;for(let z=0,L=N.length;z<L;z++)N[z]=0}function m(N){g(N,0)}function g(N,z){let L=a.newAttributes,H=a.enabledAttributes,W=a.attributeDivisors;L[N]=1,H[N]===0&&(i.enableVertexAttribArray(N),H[N]=1),W[N]!==z&&(i.vertexAttribDivisor(N,z),W[N]=z)}function M(){let N=a.newAttributes,z=a.enabledAttributes;for(let L=0,H=z.length;L<H;L++)z[L]!==N[L]&&(i.disableVertexAttribArray(L),z[L]=0)}function E(N,z,L,H,W,K,G){G===!0?i.vertexAttribIPointer(N,z,L,W,K):i.vertexAttribPointer(N,z,L,H,W,K)}function b(N,z,L,H){y();let W=H.attributes,K=L.getAttributes(),G=z.defaultAttributeValues;for(let j in K){let X=K[j];if(X.location>=0){let Q=W[j];if(Q===void 0&&(j==="instanceMatrix"&&N.instanceMatrix&&(Q=N.instanceMatrix),j==="instanceColor"&&N.instanceColor&&(Q=N.instanceColor)),Q!==void 0){let _t=Q.normalized,tt=Q.itemSize,Gt=t.get(Q);if(Gt===void 0)continue;let $=Gt.buffer,mt=Gt.type,et=Gt.bytesPerElement,yt=mt===i.INT||mt===i.UNSIGNED_INT||Q.gpuType===wo;if(Q.isInterleavedBufferAttribute){let rt=Q.data,Dt=rt.isInterleavedBuffer===!0?rt.stride:rt.itemSize,re=Q.offset;if(rt.isInstancedInterleavedBuffer||rt.isInstancedBufferAttribute){for(let Ct=0;Ct<X.locationSize;Ct++)g(X.location+Ct,rt.meshPerAttribute);N.isInstancedMesh!==!0&&H._maxInstanceCount===void 0&&(H._maxInstanceCount=rt.meshPerAttribute*rt.count)}else for(let Ct=0;Ct<X.locationSize;Ct++)m(X.location+Ct);i.bindBuffer(i.ARRAY_BUFFER,$);for(let Ct=0;Ct<X.locationSize;Ct++)E(X.location+Ct,tt/X.locationSize,mt,_t,Dt*et,(re+tt/X.locationSize*Ct)*et,yt)}else{if(Q.isInstancedBufferAttribute){for(let rt=0;rt<X.locationSize;rt++)g(X.location+rt,Q.meshPerAttribute);N.isInstancedMesh!==!0&&H._maxInstanceCount===void 0&&(H._maxInstanceCount=Q.meshPerAttribute*Q.count)}else for(let rt=0;rt<X.locationSize;rt++)m(X.location+rt);i.bindBuffer(i.ARRAY_BUFFER,$);for(let rt=0;rt<X.locationSize;rt++)E(X.location+rt,tt/X.locationSize,mt,_t,tt*et,tt/X.locationSize*rt*et,yt)}}else if(G!==void 0){let _t=G[j];if(_t!==void 0)switch(_t.length){case 2:i.vertexAttrib2fv(X.location,_t);break;case 3:i.vertexAttrib3fv(X.location,_t);break;case 4:i.vertexAttrib4fv(X.location,_t);break;default:i.vertexAttrib1fv(X.location,_t)}}}}M()}function w(){C();for(let N in n){let z=n[N];for(let L in z){let H=z[L];for(let W in H){let K=H[W];for(let G in K)c(K[G].object),delete K[G];delete H[W]}}delete n[N]}}function v(N){if(n[N.id]===void 0)return;let z=n[N.id];for(let L in z){let H=z[L];for(let W in H){let K=H[W];for(let G in K)c(K[G].object),delete K[G];delete H[W]}}delete n[N.id]}function x(N){for(let z in n){let L=n[z];for(let H in L){let W=L[H];if(W[N.id]===void 0)continue;let K=W[N.id];for(let G in K)c(K[G].object),delete K[G];delete W[N.id]}}}function T(N){for(let z in n){let L=n[z],H=N.isInstancedMesh===!0?N.id:0,W=L[H];if(W!==void 0){for(let K in W){let G=W[K];for(let j in G)c(G[j].object),delete G[j];delete W[K]}delete L[H],Object.keys(L).length===0&&delete n[z]}}}function C(){R(),r=!0,a!==s&&(a=s,h(a.object))}function R(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:o,reset:C,resetDefaultState:R,dispose:w,releaseStatesOfGeometry:v,releaseStatesOfObject:T,releaseStatesOfProgram:x,initAttributes:y,enableAttribute:m,disableUnusedAttributes:M}}function Vg(i,t,e){let n;function s(l){n=l}function a(l,h){i.drawArrays(n,l,h),e.update(h,n,1)}function r(l,h,c){c!==0&&(i.drawArraysInstanced(n,l,h,c),e.update(h,n,c))}function o(l,h,c){if(c===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,l,0,h,0,c);let d=0;for(let p=0;p<c;p++)d+=h[p];e.update(d,n,1)}this.setMode=s,this.render=a,this.renderInstances=r,this.renderMultiDraw=o}function Wg(i,t,e,n){let s;function a(){if(s!==void 0)return s;if(t.has("EXT_texture_filter_anisotropic")===!0){let x=t.get("EXT_texture_filter_anisotropic");s=i.getParameter(x.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function r(x){return!(x!==Gi&&n.convert(x)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(x){let T=x===Hi&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(x!==fi&&x!==Ei&&!T&&n.convert(x)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE))}function l(x){if(x==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";x="mediump"}return x==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let h=e.precision!==void 0?e.precision:"highp",c=l(h);c!==h&&(Ot("WebGLRenderer:",h,"not supported, using",c,"instead."),h=c);let f=e.reversedDepthBuffer===!0&&t.has("EXT_clip_control"),d=e.logarithmicDepthBuffer===!0&&f===!1;e.reversedDepthBuffer===!0&&f===!1&&Ot("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),e.logarithmicDepthBuffer===!0&&f===!0&&Ot("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let p=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),u=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),y=i.getParameter(i.MAX_TEXTURE_SIZE),m=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),g=i.getParameter(i.MAX_VERTEX_ATTRIBS),M=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),E=i.getParameter(i.MAX_VARYING_VECTORS),b=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),w=i.getParameter(i.MAX_SAMPLES),v=i.getParameter(i.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:a,getMaxPrecision:l,textureFormatReadable:r,textureTypeReadable:o,precision:h,logarithmicDepthBuffer:d,reversedDepthBuffer:f,maxTextures:p,maxVertexTextures:u,maxTextureSize:y,maxCubemapSize:m,maxAttributes:g,maxVertexUniforms:M,maxVaryings:E,maxFragmentUniforms:b,maxSamples:w,samples:v}}function Xg(i){let t=this,e=null,n=0,s=!1,a=!1,r=new Bi,o=new Bt,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(f,d){let p=f.length!==0||d||n!==0||s;return s=d,n=f.length,p},this.beginShadows=function(){a=!0,c(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(f,d){e=c(f,d,0)},this.setState=function(f,d,p){let u=f.clippingPlanes,y=f.clipIntersection,m=f.clipShadows,g=i.get(f);if(!s||u===null||u.length===0||a&&!m)a?c(null):h();else{let M=a?0:n,E=M*4,b=g.clippingState||null;l.value=b,b=c(u,d,E,p);for(let w=0;w!==E;++w)b[w]=e[w];g.clippingState=b,this.numIntersection=y?this.numPlanes:0,this.numPlanes+=M}};function h(){l.value!==e&&(l.value=e,l.needsUpdate=n>0),t.numPlanes=n,t.numIntersection=0}function c(f,d,p,u){let y=f!==null?f.length:0,m=null;if(y!==0){if(m=l.value,u!==!0||m===null){let g=p+y*4,M=d.matrixWorldInverse;o.getNormalMatrix(M),(m===null||m.length<g)&&(m=new Float32Array(g));for(let E=0,b=p;E!==y;++E,b+=4)r.copy(f[E]).applyMatrix4(M,o),r.normal.toArray(m,b),m[b+3]=r.constant}l.value=m,l.needsUpdate=!0}return t.numPlanes=y,t.numIntersection=0,m}}var Mu=256,qg=3,Yg=20,Gu=256,Vu=16,$g=3,Zg=new U,Jg=new zt,cl=class i{constructor(t){this._renderer=t,this._cubeSize=0,this._sourceTarget=null,this._cubeMapGenerator=new ll(t,"PMREM"),this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(t,e=0,n=.1,s=100,a={}){let{size:r=256,position:o=Zg}=a,l=this._renderer;this._setSize(r);let h=this._allocateTarget(),c=this._getSourceTarget(!0);e>0&&(c.texture.mipmapsAutoUpdate=!1);let f=l.autoClear,d=l.autoClearColor,p=l.autoClearDepth,u=l.autoClearStencil,y=t.background;l.autoClear=!0,l.autoClearColor=!0,l.autoClearDepth=!0,l.autoClearStencil=!0,y===null&&(t.background=l.getClearColor(Jg));let m=new zs(n,s,c);return m.position.copy(o),m.update(l,t),l.autoClear=f,l.autoClearColor=d,l.autoClearDepth=p,l.autoClearStencil=u,t.background=y,e>0&&(c.texture.mipmapsAutoUpdate=!0,this._blur(h,e)),this._applyPMREM(h),h}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubeMapGenerator.compileCubemapShader()}compileEquirectangularShader(){this._cubeMapGenerator.compileEquirectangularShader()}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._cubeMapGenerator.dispose()}static lodToRoughness(t,e){return e>0?1-Math.sqrt(1-t/e):0}_setSize(t){this._cubeSize=Math.max(Mu,al(t))}_fromTexture(t,e){t.mapping===xn||t.mapping===Ln?this._setSize(t.image.length===0?Mu:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4);let n=e||this._allocateTarget();return this._cubeMapGenerator.fromTexture(t,this._getSourceTarget()),this._applyPMREM(n),n}_allocateTarget(){let t=this._cubeSize,e=hl(t,!1,!1),n=Math.log2(t)-qg;for(let s=0;s<=n;s++)e.texture.mipmaps.push({width:t>>s,height:t>>s});return e.texture.name="PMREM",e.texture.isPMREMTexture=!0,e}_getSourceTarget(t=!1){let e=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==e||t&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=hl(e,!0,t)),this._sourceTarget}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=Kg(),this._integrationMaterial=jg());let e=this._cubeSize,n=t.texture.mipmaps.length-1,s=this._ggxMaterial.uniforms;s.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(e/Vu);for(let r=0;r<=n;r++){let o=i.lodToRoughness(r,n);if(r>n-$g)a.roughness.value=o,this._cubeMapGenerator.render(t,r,this._integrationMaterial);else{let l=o>0?Math.log2(e)+.5*Math.log2(6/(Gu*Math.pow(o,4)))+.5:0;s.roughness.value=o,s.lodBias.value=l,this._cubeMapGenerator.render(t,r,this._ggxMaterial)}}}_blur(t,e){this._blurMaterial===null&&(this._blurMaterial=Qg());let n=this._blurMaterial,s=n.uniforms,a=this._sourceTarget;s.sigma.value=Math.min(e,Math.PI)/Math.SQRT2,s.envMap.value=a.texture,this._cubeMapGenerator.render(t,0,n),s.envMap.value=t.texture,this._cubeMapGenerator.render(a,0,n)}};function Kg(){return qs("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${Gu}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function jg(){return qs("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:Vu}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function Qg(){return qs("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${Yg}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function t1(i){let t=new WeakMap,e=new WeakMap,n=null;function s(d,p=!1){return d==null?null:p?r(d):a(d)}function a(d){if(d&&d.isTexture){let p=d.mapping;if(p===Fa||p===Ba)if(t.has(d)){let u=t.get(d).texture;return o(u,d.mapping)}else{let u=d.image;if(u&&u.height>0){let y=new Za(u.height);return y.fromEquirectangularTexture(i,d),t.set(d,y),d.addEventListener("dispose",h),o(y.texture,d.mapping)}else return null}}return d}function r(d){if(d&&d.isTexture&&d.isPMREMTexture!==!0){let p=d.mapping,u=p===Fa||p===Ba,y=p===xn||p===Ln;if(u||y){let m=e.get(d),g=m!==void 0?m.texture.pmremVersion:0;if(d.isRenderTargetTexture&&d.pmremVersion!==g)return n===null&&(n=new cl(i)),m=u?n.fromEquirectangular(d,m):n.fromCubemap(d,m),m.texture.pmremVersion=d.pmremVersion,e.set(d,m),m.texture;if(m!==void 0)return m.texture;{let M=d.image;return u&&M&&M.height>0||y&&M&&l(M)?(n===null&&(n=new cl(i)),m=u?n.fromEquirectangular(d):n.fromCubemap(d),m.texture.pmremVersion=d.pmremVersion,e.set(d,m),d.addEventListener("dispose",c),m.texture):null}}}return d}function o(d,p){return p===Fa?d.mapping=xn:p===Ba&&(d.mapping=Ln),d}function l(d){let p=0,u=6;for(let y=0;y<u;y++)d[y]!==void 0&&p++;return p===u}function h(d){let p=d.target;p.removeEventListener("dispose",h);let u=t.get(p);u!==void 0&&(t.delete(p),u.dispose())}function c(d){let p=d.target;p.removeEventListener("dispose",c);let u=e.get(p);u!==void 0&&(e.delete(p),u.dispose())}function f(){t=new WeakMap,e=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:s,dispose:f}}function e1(i){let t={};function e(n){if(t[n]!==void 0)return t[n];let s=i.getExtension(n);return t[n]=s,s}return{has:function(n){return e(n)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(n){let s=e(n);return s===null&&Ki("WebGLRenderer: "+n+" extension not supported."),s}}}function i1(i,t,e,n){let s={},a=new WeakMap,r=new FinalizationRegistry(u=>delete s[u]);function o(u){l(u.target)}function l(u){u.index!==null&&t.remove(u.index);for(let m in u.attributes)t.remove(u.attributes[m]);u.removeEventListener("dispose",o),delete s[u.id],r.unregister(u);let y=a.get(u);y&&(t.remove(y),a.delete(u)),n.releaseStatesOfGeometry(u),u.isInstancedBufferGeometry===!0&&delete u._maxInstanceCount,e.memory.geometries--}function h(u,y){return s[y.id]!==void 0||(y.addEventListener("dispose",o),s[y.id]=new WeakRef(y),r.register(y,y.id,y),e.memory.geometries++),y}function c(u){let y=u.attributes;for(let m in y)t.update(y[m],i.ARRAY_BUFFER)}function f(u){let y=u.index,m=u.attributes.position,g=0;if(m===void 0)return;let M=y!==null?y.count:m.count-1,E=m.count>=65535?_a:va,b=new E(Math.ceil(M/3)*6,1),w=b.array;if(y!==null){let x=y.array;g=y.version;for(let T=0,C=0;T<M;T+=3){let R=x[T+0],N=x[T+1],z=x[T+2];w[C++]=R,w[C++]=N,w[C++]=N,w[C++]=z,w[C++]=z,w[C++]=R}}else{g=m.version;for(let x=0,T=0;x<M;x+=3){let C=x+0,R=x+1,N=x+2;w[T++]=C,w[T++]=R,w[T++]=R,w[T++]=N,w[T++]=N,w[T++]=C}}b.version=g;let v=a.get(u);v&&t.remove(v),a.set(u,b)}function d(u){let y=a.get(u);if(y){let m=u.index;m!==null&&y.version<m.version&&f(u)}else f(u);return a.get(u)}function p(){for(let u in s){let y=s[u].deref();y!==void 0&&l(y)}}return{get:h,update:c,getWireframeAttribute:d,dispose:p}}function n1(i,t,e){let n;function s(f){n=f}let a,r;function o(f){a=f.type,r=f.bytesPerElement}function l(f,d){i.drawElements(n,d,a,f*r),e.update(d,n,1)}function h(f,d,p){p!==0&&(i.drawElementsInstanced(n,d,a,f*r,p),e.update(d,n,p))}function c(f,d,p){if(p===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,d,0,a,f,0,p);let y=0;for(let m=0;m<p;m++)y+=d[m];e.update(y,n,1)}this.setMode=s,this.setIndex=o,this.render=l,this.renderInstances=h,this.renderMultiDraw=c}function s1(i){let t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function n(a,r,o){switch(e.calls++,r){case i.TRIANGLES:e.triangles+=o*(a/3);break;case i.LINES:e.lines+=o*(a/2);break;case i.LINE_STRIP:e.lines+=o*(a-1);break;case i.LINE_LOOP:e.lines+=o*a;break;case i.POINTS:e.points+=o*a;break;default:Ut("WebGLInfo: Unknown draw mode:",r);break}}function s(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:s,update:n}}function a1(i,t,e){let n=new WeakMap,s=new se;function a(r,o,l){let h=r.morphTargetInfluences,c=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,f=c!==void 0?c.length:0,d=n.get(o);if(d===void 0||d.count!==f){let C=function(){x.dispose(),n.delete(o),o.removeEventListener("dispose",C)};d!==void 0&&d.texture.dispose();let p=o.morphAttributes.position!==void 0,u=o.morphAttributes.normal!==void 0,y=o.morphAttributes.color!==void 0,m=o.morphAttributes.position||[],g=o.morphAttributes.normal||[],M=o.morphAttributes.color||[],E=0;p===!0&&(E=1),u===!0&&(E=2),y===!0&&(E=3);let b=o.attributes.position.count*E,w=1;b>t.maxTextureSize&&(w=Math.ceil(b/t.maxTextureSize),b=t.maxTextureSize);let v=new Float32Array(b*w*4*f),x=new ga(v,b,w,f);x.type=Ei,x.needsUpdate=!0;let T=E*4;for(let R=0;R<f;R++){let N=m[R],z=g[R],L=M[R],H=b*w*4*R;for(let W=0;W<N.count;W++){let K=W*T;p===!0&&(s.fromBufferAttribute(N,W),v[H+K+0]=s.x,v[H+K+1]=s.y,v[H+K+2]=s.z,v[H+K+3]=0),u===!0&&(s.fromBufferAttribute(z,W),v[H+K+4]=s.x,v[H+K+5]=s.y,v[H+K+6]=s.z,v[H+K+7]=0),y===!0&&(s.fromBufferAttribute(L,W),v[H+K+8]=s.x,v[H+K+9]=s.y,v[H+K+10]=s.z,v[H+K+11]=L.itemSize===4?s.w:1)}}d={count:f,texture:x,size:new Jt(b,w)},n.set(o,d),o.addEventListener("dispose",C)}if(r.isInstancedMesh===!0&&r.morphTexture!==null)l.getUniforms().setValue(i,"morphTexture",r.morphTexture,e);else{let p=0;for(let y=0;y<h.length;y++)p+=h[y];let u=o.morphTargetsRelative?1:1-p;l.getUniforms().setValue(i,"morphTargetBaseInfluence",u),l.getUniforms().setValue(i,"morphTargetInfluences",h)}l.getUniforms().setValue(i,"morphTargetsTexture",d.texture,e),l.getUniforms().setValue(i,"morphTargetsTextureSize",d.size)}return{update:a}}function r1(i,t,e,n,s){let a=new WeakMap;function r(h){let c=s.render.frame,f=h.geometry,d=t.get(h,f);if(a.get(d)!==c&&(t.update(d),a.set(d,c)),h.isInstancedMesh&&(h.hasEventListener("dispose",l)===!1&&h.addEventListener("dispose",l),a.get(h)!==c&&(e.update(h.instanceMatrix,i.ARRAY_BUFFER),h.instanceColor!==null&&e.update(h.instanceColor,i.ARRAY_BUFFER),a.set(h,c))),h.isSkinnedMesh){let p=h.skeleton;a.get(p)!==c&&(p.update(),a.set(p,c))}return d}function o(){a=new WeakMap}function l(h){let c=h.target;c.removeEventListener("dispose",l),n.releaseStatesOfObject(c),e.remove(c.instanceMatrix),c.instanceColor!==null&&e.remove(c.instanceColor)}return{update:r,dispose:o}}var o1={[Ah]:"LINEAR_TONE_MAPPING",[Rh]:"REINHARD_TONE_MAPPING",[Ih]:"CINEON_TONE_MAPPING",[Ch]:"ACES_FILMIC_TONE_MAPPING",[kh]:"AGX_TONE_MAPPING",[Dh]:"NEUTRAL_TONE_MAPPING",[Ph]:"CUSTOM_TONE_MAPPING"};function l1(i,t,e,n,s,a){let r=new ui(t,e,{type:i,depthBuffer:s,stencilBuffer:a,samples:n?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),o=null,l=null,h=null,c=new ii;c.setAttribute("position",new ti([-1,3,0,-1,-1,0,3,-1,0],3)),c.setAttribute("uv",new ti([0,2,0,0,2,0],2));let f=new wi({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),d=new ye(c,f),p=new bo(-1,1,1,-1,0,1),u=null,y=null,m=!1,g,M=null,E=[],b=!1,w=performance.now();this.setSize=function(v,x){r.setSize(v,x),o!==null&&o.setSize(v,x),l!==null&&l.setSize(v,x);for(let T=0;T<E.length;T++){let C=E[T];C.setSize&&C.setSize(v,x)}},this.setEffects=function(v){E=v,b=E.length>0&&E[0].isRenderPass===!0;let x=r.width,T=r.height;E.length>0&&o===null&&(o=new ui(x,T,{type:Hi,depthBuffer:!1,stencilBuffer:!1}),l=new ui(x,T,{type:Hi,depthBuffer:!1,stencilBuffer:!1}));let C=s===!0&&E.some(R=>R.needsDepthTexture===!0);C!==(r.depthTexture!==null)&&(C===!0&&h===null&&(h=new yn(x,T),a===!0&&(h.format=nn,h.type=os)),r.dispose(),r.depthTexture=C?h:null,r.resolveDepthBuffer=C,r.storeMultisampledDepthBuffer=C);for(let R=0;R<E.length;R++){let N=E[R];N.setSize&&N.setSize(x,T),C&&N.needsDepthTexture===!0&&N.setDepthTexture&&N.setDepthTexture(h)}},this.begin=function(v,x){if(m||v.toneMapping===Ti&&E.length===0)return!1;if(M=x,x!==null){let T=x.width,C=x.height;(r.width!==T||r.height!==C)&&this.setSize(T,C)}return b===!1&&v.setRenderTarget(r),g=v.toneMapping,v.toneMapping=Ti,!0},this.hasRenderPass=function(){return b},this.end=function(v){v.toneMapping=g,m=!0;let x=performance.now(),T=(x-w)/1e3;w=x;let C=r,R=o;for(let N=0;N<E.length;N++){let z=E[N];z.enabled!==!1&&(z.render(v,R,C,T),z.needsSwap!==!1&&(C=R,R=R===o?l:o))}if(u!==v.outputColorSpace||y!==v.toneMapping){u=v.outputColorSpace,y=v.toneMapping,f.defines={},jt.getTransfer(u)===ae&&(f.defines.SRGB_TRANSFER="");let N=o1[y];N&&(f.defines[N]=""),f.needsUpdate=!0}f.uniforms.tDiffuse.value=C.texture,v.setRenderTarget(M),v.render(d,p),M=null,m=!1},this.isCompositing=function(){return m},this.dispose=function(){r.dispose(),o!==null&&o.dispose(),l!==null&&l.dispose(),h!==null&&h.dispose(),c.dispose(),f.dispose()}}var Wu=new Ge,Xu=new yn(1,1),qu=new wa(1),Yu=new ga,$u=new eo,Zu=new Ma,wu=[],Su=[],Tu=new Float32Array(16),Eu=new Float32Array(9),Au=new Float32Array(4);function Ys(i,t,e){let n=i[0];if(n<=0||n>0)return i;let s=t*e,a=wu[s];if(a===void 0&&(a=new Float32Array(s),wu[s]=a),t!==0){n.toArray(a,0);for(let r=1,o=0;r!==t;++r)o+=e,i[r].toArray(a,o)}return a}function ke(i,t){if(i.length!==t.length)return!1;for(let e=0,n=i.length;e<n;e++)if(i[e]!==t[e])return!1;return!0}function De(i,t){for(let e=0,n=t.length;e<n;e++)i[e]=t[e]}function dl(i,t){let e=Su[t];e===void 0&&(e=new Int32Array(t),Su[t]=e);for(let n=0;n!==t;++n)e[n]=i.allocateTextureUnit();return e}function h1(i,t){let e=this.cache;e[0]!==t&&(i.uniform1f(this.addr,t),e[0]=t)}function c1(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(ke(e,t))return;i.uniform2fv(this.addr,t),De(e,t)}}function u1(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(i.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(ke(e,t))return;i.uniform3fv(this.addr,t),De(e,t)}}function d1(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(ke(e,t))return;i.uniform4fv(this.addr,t),De(e,t)}}function f1(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(ke(e,t))return;i.uniformMatrix2fv(this.addr,!1,t),De(e,t)}else{if(ke(e,n))return;Au.set(n),i.uniformMatrix2fv(this.addr,!1,Au),De(e,n)}}function p1(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(ke(e,t))return;i.uniformMatrix3fv(this.addr,!1,t),De(e,t)}else{if(ke(e,n))return;Eu.set(n),i.uniformMatrix3fv(this.addr,!1,Eu),De(e,n)}}function m1(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(ke(e,t))return;i.uniformMatrix4fv(this.addr,!1,t),De(e,t)}else{if(ke(e,n))return;Tu.set(n),i.uniformMatrix4fv(this.addr,!1,Tu),De(e,n)}}function g1(i,t){let e=this.cache;t=Number(t),e[0]!==t&&(i.uniform1i(this.addr,t),e[0]=t)}function y1(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(ke(e,t))return;i.uniform2iv(this.addr,t),De(e,t)}}function x1(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(ke(e,t))return;i.uniform3iv(this.addr,t),De(e,t)}}function b1(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(ke(e,t))return;i.uniform4iv(this.addr,t),De(e,t)}}function v1(i,t){let e=this.cache;e[0]!==t&&(i.uniform1ui(this.addr,t),e[0]=t)}function _1(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(ke(e,t))return;i.uniform2uiv(this.addr,t),De(e,t)}}function M1(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(ke(e,t))return;i.uniform3uiv(this.addr,t),De(e,t)}}function w1(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(ke(e,t))return;i.uniform4uiv(this.addr,t),De(e,t)}}function fl(i){return i.version===0&&(i.compareFunction=qh,i.needsUpdate=!0),i}function S1(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let a;this.type===i.SAMPLER_2D_SHADOW?a=fl(Xu):a=Wu,e.setTexture2D(t||a,s)}function T1(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture3D(t||$u,s)}function E1(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let a;this.type===i.SAMPLER_CUBE_SHADOW?a=fl(qu):a=Zu,e.setTextureCube(t||a,s)}function A1(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture2DArray(t||Yu,s)}function R1(i){switch(i){case 5126:return h1;case 35664:return c1;case 35665:return u1;case 35666:return d1;case 35674:return f1;case 35675:return p1;case 35676:return m1;case 5124:case 35670:return g1;case 35667:case 35671:return y1;case 35668:case 35672:return x1;case 35669:case 35673:return b1;case 5125:return v1;case 36294:return _1;case 36295:return M1;case 36296:return w1;case 35678:case 36198:case 36298:case 36306:case 35682:return S1;case 35679:case 36299:case 36307:return T1;case 35680:case 36300:case 36308:case 36293:return E1;case 36289:case 36303:case 36311:case 36292:return A1}}function I1(i,t){i.uniform1fv(this.addr,t)}function C1(i,t){let e=Ys(t,this.size,2);i.uniform2fv(this.addr,e)}function P1(i,t){let e=Ys(t,this.size,3);i.uniform3fv(this.addr,e)}function k1(i,t){let e=Ys(t,this.size,4);i.uniform4fv(this.addr,e)}function D1(i,t){let e=Ys(t,this.size,4);i.uniformMatrix2fv(this.addr,!1,e)}function L1(i,t){let e=Ys(t,this.size,9);i.uniformMatrix3fv(this.addr,!1,e)}function N1(i,t){let e=Ys(t,this.size,16);i.uniformMatrix4fv(this.addr,!1,e)}function U1(i,t){i.uniform1iv(this.addr,t)}function O1(i,t){i.uniform2iv(this.addr,t)}function F1(i,t){i.uniform3iv(this.addr,t)}function B1(i,t){i.uniform4iv(this.addr,t)}function z1(i,t){i.uniform1uiv(this.addr,t)}function H1(i,t){i.uniform2uiv(this.addr,t)}function G1(i,t){i.uniform3uiv(this.addr,t)}function V1(i,t){i.uniform4uiv(this.addr,t)}function W1(i,t,e){let n=this.cache,s=t.length,a=dl(e,s);ke(n,a)||(i.uniform1iv(this.addr,a),De(n,a));let r;this.type===i.SAMPLER_2D_SHADOW?r=fl(Xu):r=Wu;for(let o=0;o!==s;++o)e.setTexture2D(t[o]||r,a[o])}function X1(i,t,e){let n=this.cache,s=t.length,a=dl(e,s);ke(n,a)||(i.uniform1iv(this.addr,a),De(n,a));for(let r=0;r!==s;++r)e.setTexture3D(t[r]||$u,a[r])}function q1(i,t,e){let n=this.cache,s=t.length,a=dl(e,s);ke(n,a)||(i.uniform1iv(this.addr,a),De(n,a));let r;this.type===i.SAMPLER_CUBE_SHADOW?r=fl(qu):r=Zu;for(let o=0;o!==s;++o)e.setTextureCube(t[o]||r,a[o])}function Y1(i,t,e){let n=this.cache,s=t.length,a=dl(e,s);ke(n,a)||(i.uniform1iv(this.addr,a),De(n,a));for(let r=0;r!==s;++r)e.setTexture2DArray(t[r]||Yu,a[r])}function $1(i){switch(i){case 5126:return I1;case 35664:return C1;case 35665:return P1;case 35666:return k1;case 35674:return D1;case 35675:return L1;case 35676:return N1;case 5124:case 35670:return U1;case 35667:case 35671:return O1;case 35668:case 35672:return F1;case 35669:case 35673:return B1;case 5125:return z1;case 36294:return H1;case 36295:return G1;case 36296:return V1;case 35678:case 36198:case 36298:case 36306:case 35682:return W1;case 35679:case 36299:case 36307:return X1;case 35680:case 36300:case 36308:case 36293:return q1;case 36289:case 36303:case 36311:case 36292:return Y1}}var lc=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.setValue=R1(e.type)}},hc=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=$1(e.type)}},cc=class{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,n){let s=this.seq;for(let a=0,r=s.length;a!==r;++a){let o=s[a];o.setValue(t,e[o.id],n)}}},ac=/(\w+)(\])?(\[|\.)?/g;function Ru(i,t){i.seq.push(t),i.map[t.id]=t}function Z1(i,t,e){let n=i.name,s=n.length;for(ac.lastIndex=0;;){let a=ac.exec(n),r=ac.lastIndex,o=a[1],l=a[2]==="]",h=a[3];if(l&&(o=o|0),h===void 0||h==="["&&r+2===s){Ru(e,h===void 0?new lc(o,i,t):new hc(o,i,t));break}else{let f=e.map[o];f===void 0&&(f=new cc(o),Ru(e,f)),e=f}}}var Xs=class{constructor(t,e){this.seq=[],this.map={};let n=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let o=t.getActiveUniform(e,r),l=t.getUniformLocation(e,o.name);Z1(o,l,this)}let s=[],a=[];for(let r of this.seq)r.type===t.SAMPLER_2D_SHADOW||r.type===t.SAMPLER_CUBE_SHADOW||r.type===t.SAMPLER_2D_ARRAY_SHADOW?s.push(r):a.push(r);s.length>0&&(this.seq=s.concat(a))}setValue(t,e,n,s){let a=this.map[e];a!==void 0&&a.setValue(t,n,s)}setOptional(t,e,n){let s=e[n];s!==void 0&&this.setValue(t,n,s)}static upload(t,e,n,s){for(let a=0,r=e.length;a!==r;++a){let o=e[a],l=n[o.id];l.needsUpdate!==!1&&o.setValue(t,l.value,s)}}static seqWithValue(t,e){let n=[];for(let s=0,a=t.length;s!==a;++s){let r=t[s];r.id in e&&n.push(r)}return n}};function Iu(i,t,e){let n=i.createShader(t);return i.shaderSource(n,e),i.compileShader(n),n}var J1=37297,K1=0;function j1(i,t){let e=i.split(`
`),n=[],s=Math.max(t-6,0),a=Math.min(t+6,e.length);for(let r=s;r<a;r++){let o=r+1;n.push(`${o===t?">":" "} ${o}: ${e[r]}`)}return n.join(`
`)}var Cu=new Bt;function Q1(i){jt._getMatrix(Cu,jt.workingColorSpace,i);let t=`mat3( ${Cu.elements.map(e=>e.toFixed(4))} )`;switch(jt.getTransfer(i)){case fa:return[t,"LinearTransferOETF"];case ae:return[t,"sRGBTransferOETF"];default:return Ot("WebGLProgram: Unsupported color space: ",i),[t,"LinearTransferOETF"]}}function Pu(i,t,e){let n=i.getShaderParameter(t,i.COMPILE_STATUS),a=(i.getShaderInfoLog(t)||"").trim();if(n&&a==="")return"";let r=/ERROR: 0:(\d+)/.exec(a);if(r){let o=parseInt(r[1]);return e.toUpperCase()+`

`+a+`

`+j1(i.getShaderSource(t),o)}else return a}function ty(i,t){let e=Q1(t);return[`vec4 ${i}( vec4 value ) {`,`	return ${e[1]}( vec4( ${e[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}var ey={[Ah]:"Linear",[Rh]:"Reinhard",[Ih]:"Cineon",[Ch]:"ACESFilmic",[kh]:"AgX",[Dh]:"Neutral",[Ph]:"Custom"};function iy(i,t){let e=ey[t];return e===void 0?(Ot("WebGLProgram: Unsupported toneMapping:",t),"vec3 "+i+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+i+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}var ol=new U;function ny(){jt.getLuminanceCoefficients(ol);let i=ol.x.toFixed(4),t=ol.y.toFixed(4),e=ol.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function sy(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter($a).join(`
`)}function ay(i){let t=[];for(let e in i){let n=i[e];n!==!1&&t.push("#define "+e+" "+n)}return t.join(`
`)}function ry(i,t){let e={},n=i.getProgramParameter(t,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){let a=i.getActiveAttrib(t,s),r=a.name,o=1;a.type===i.FLOAT_MAT2&&(o=2),a.type===i.FLOAT_MAT3&&(o=3),a.type===i.FLOAT_MAT4&&(o=4),e[r]={type:a.type,location:i.getAttribLocation(t,r),locationSize:o}}return e}function $a(i){return i!==""}function ku(i,t){let e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return i.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function Du(i,t){return i.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var oy=/^[ \t]*#include +<([\w\d./]+)>/gm;function uc(i){return i.replace(oy,ly)}function ly(i,t){let e=qt[t];if(e===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+t+">");return uc(e)}var hy=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Lu(i){return i.replace(hy,cy)}function cy(i,t,e,n){let s="";for(let a=parseInt(t);a<parseInt(e);a++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+a+" ]").replace(/UNROLLED_LOOP_INDEX/g,a);return s}function Nu(i){let t=`precision ${i.precision} float;
	precision ${i.precision} int;
	precision ${i.precision} sampler2D;
	precision ${i.precision} samplerCube;
	precision ${i.precision} sampler3D;
	precision ${i.precision} sampler2DArray;
	precision ${i.precision} sampler2DShadow;
	precision ${i.precision} samplerCubeShadow;
	precision ${i.precision} sampler2DArrayShadow;
	precision ${i.precision} isampler2D;
	precision ${i.precision} isampler3D;
	precision ${i.precision} isamplerCube;
	precision ${i.precision} isampler2DArray;
	precision ${i.precision} usampler2D;
	precision ${i.precision} usampler3D;
	precision ${i.precision} usamplerCube;
	precision ${i.precision} usampler2DArray;
	`;return i.precision==="highp"?t+=`
#define HIGH_PRECISION`:i.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:i.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}var uy={[La]:"SHADOWMAP_TYPE_PCF",[Hs]:"SHADOWMAP_TYPE_VSM"};function dy(i){return uy[i.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}var fy={[Ln]:"ENVMAP_MODE_REFRACTION"};function py(i){return i.envMap===!1?"ENVMAP_MODE_REFLECTION":fy[i.envMapMode]||"ENVMAP_MODE_REFLECTION"}var my={[Eh]:"ENVMAP_BLENDING_MULTIPLY",[Z0]:"ENVMAP_BLENDING_MIX",[J0]:"ENVMAP_BLENDING_ADD"};function gy(i){return i.envMap===!1?"ENVMAP_BLENDING_NONE":my[i.combine]||"ENVMAP_BLENDING_NONE"}function yy(i,t,e,n){let s=i.getContext(),a=e.defines,r=e.vertexShader,o=e.fragmentShader,l=dy(e),h=e.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",c=py(e),f=gy(e),d=sy(e),p=ay(a),u=s.createProgram(),y,m,g=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(y=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,p].filter($a).join(`
`),y.length>0&&(y+=`
`),m=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,p].filter($a).join(`
`),m.length>0&&(m+=`
`)):(y=[Nu(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,p,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+c:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+e.diffuseRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexNormals?"#define HAS_NORMAL":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter($a).join(`
`),m=[Nu(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,p,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+h:"",e.envMap?"#define "+c:"",e.envMap?"#define "+f:"",e.envMapPMREM?"#define ENVMAP_MAX_LOD "+e.envMapMaxLod+".0":"",e.envMapPMREM?"#define ENVMAP_SIZE "+e.envMapSize+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",e.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.retroreflection?"#define USE_RETROREFLECTION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor?"#define USE_COLOR":"",e.vertexAlphas||e.batchingColor?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==Ti?"#define TONE_MAPPING":"",e.toneMapping!==Ti?qt.tonemapping_pars_fragment:"",e.toneMapping!==Ti?iy("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",qt.colorspace_pars_fragment,ty("linearToOutputTexel",e.outputColorSpace),ny(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter($a).join(`
`)),r=uc(r),r=ku(r,e),r=Du(r,e),o=uc(o),o=ku(o,e),o=Du(o,e),r=Lu(r),o=Lu(o),e.isRawShaderMaterial!==!0&&(g=`#version 300 es
`,y=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+y,m=["#define varying in",e.glslVersion===Vi?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===Vi?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+m);let M=g+y+r,E=g+m+o,b=Iu(s,s.VERTEX_SHADER,M),w=Iu(s,s.FRAGMENT_SHADER,E);s.attachShader(u,b),s.attachShader(u,w),e.index0AttributeName!==void 0?s.bindAttribLocation(u,0,e.index0AttributeName):e.hasPositionAttribute===!0&&s.bindAttribLocation(u,0,"position"),s.linkProgram(u);function v(R){if(i.debug.checkShaderErrors){let N=s.getProgramInfoLog(u)||"",z=s.getShaderInfoLog(b)||"",L=s.getShaderInfoLog(w)||"",H=N.trim(),W=z.trim(),K=L.trim(),G=!0,j=!0;if(s.getProgramParameter(u,s.LINK_STATUS)===!1)if(G=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,u,b,w);else{let X=Pu(s,b,"vertex"),Q=Pu(s,w,"fragment");Ut("WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(u,s.VALIDATE_STATUS)+`

Material Name: `+R.name+`
Material Type: `+R.type+`

Program Info Log: `+H+`
`+X+`
`+Q)}else H!==""?Ot("WebGLProgram: Program Info Log:",H):(W===""||K==="")&&(j=!1);j&&(R.diagnostics={runnable:G,programLog:H,vertexShader:{log:W,prefix:y},fragmentShader:{log:K,prefix:m}})}s.deleteShader(b),s.deleteShader(w),x=new Xs(s,u),T=ry(s,u)}let x;this.getUniforms=function(){return x===void 0&&v(this),x};let T;this.getAttributes=function(){return T===void 0&&v(this),T};let C=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return C===!1&&(C=s.getProgramParameter(u,J1)),C},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(u),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=K1++,this.cacheKey=t,this.usedTimes=1,this.program=u,this.vertexShader=b,this.fragmentShader=w,this}var xy=0,dc=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t,e,n){let s=this._getShaderCacheForMaterial(t);return s.has(e)===!1&&(s.add(e),e.usedTimes++),s.has(n)===!1&&(s.add(n),n.usedTimes++),this}remove(t){let e=this.materialCache.get(t);for(let n of e)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(t),this}getVertexShaderStage(t){return this._getShaderStage(t.vertexShader)}getFragmentShaderStage(t){return this._getShaderStage(t.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){let e=this.materialCache,n=e.get(t);return n===void 0&&(n=new Set,e.set(t,n)),n}_getShaderStage(t){let e=this.shaderCache,n=e.get(t);return n===void 0&&(n=new fc(t),e.set(t,n)),n}},fc=class{constructor(t){this.id=xy++,this.code=t,this.usedTimes=0}};function by(i){return i===Nn||i===Wa||i===Xa}function vy(i,t,e,n,s,a){let r=new ya,o=new dc,l=new Set,h=[],c=new Map,f=n.logarithmicDepthBuffer,d={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function p(x){return l.add(x),x===0?"uv":`uv${x}`}function u(x,T,C,R,N,z){let L=R.fog,H=N.geometry,W=x.isMeshStandardMaterial||x.isMeshLambertMaterial||x.isMeshPhongMaterial?R.environment:null,K=x.isMeshStandardMaterial||x.isMeshLambertMaterial&&!x.envMap||x.isMeshPhongMaterial&&!x.envMap,G=t.get(x.envMap||W,K),j=d[x.type],X=n.precision;x.precision!==null&&(X=n.getMaxPrecision(x.precision),X!==x.precision&&Ot("WebGLProgram.getParameters:",x.precision,"not supported, using",X,"instead."));let Q=H.morphAttributes.position||H.morphAttributes.normal||H.morphAttributes.color,_t=Q!==void 0?Q.length:0,tt=0;H.morphAttributes.position!==void 0&&(tt=1),H.morphAttributes.normal!==void 0&&(tt=2),H.morphAttributes.color!==void 0&&(tt=3);let Gt,$,mt,et;if(j){let bt=an[j];Gt=bt.vertexShader,$=bt.fragmentShader}else{Gt=x.vertexShader,$=x.fragmentShader;let bt=o.getVertexShaderStage(x),Xt=o.getFragmentShaderStage(x);o.update(x,bt,Xt),mt=bt.id,et=Xt.id}let yt=i.getRenderTarget(),rt=i.state.buffers.depth.getReversed(),Dt=N.isInstancedMesh===!0,re=N.isBatchedMesh===!0,Ct=!!x.map,ee=!!x.matcap,oe=!!G,Yt=oe&&G.isPMREMTexture===!0,ze=!!x.aoMap,_e=!!x.lightMap,pi=!!x.bumpMap&&x.wireframe===!1,pe=!!x.normalMap,ki=!!x.displacementMap,He=!!x.emissiveMap,oi=!!x.metalnessMap,mi=!!x.roughnessMap,gi=x.anisotropy>0,D=x.clearcoat>0,yi=x.diffuseRoughness>0,me=x.dispersion>0,ge=x.retroreflectivity>0,ut=x.iridescence>0,Re=x.sheen>0,Lt=x.transmission>0,Ht=gi&&!!x.anisotropyMap,A=D&&!!x.clearcoatMap,_=D&&!!x.clearcoatNormalMap,O=D&&!!x.clearcoatRoughnessMap,it=yi&&!!x.diffuseRoughnessMap,J=ut&&!!x.iridescenceMap,lt=ut&&!!x.iridescenceThicknessMap,dt=Re&&!!x.sheenColorMap,Y=Re&&!!x.sheenRoughnessMap,Z=!!x.specularMap,ct=!!x.specularColorMap,St=!!x.specularIntensityMap,I=Lt&&!!x.transmissionMap,q=Lt&&!!x.thicknessMap,nt=!!x.gradientMap,at=!!x.alphaMap,gt=x.alphaTest>0,xt=!!x.alphaHash,Nt=!!x.extensions,st=Ti;x.toneMapped&&(yt===null||yt.isXRRenderTarget===!0)&&(st=i.toneMapping);let Wt=Yt?G.isCompressedCubeTexture?G.image[0].mipmaps:G.mipmaps:null,It={shaderID:j,shaderType:x.type,shaderName:x.name,vertexShader:Gt,fragmentShader:$,defines:x.defines,customVertexShaderID:mt,customFragmentShaderID:et,isRawShaderMaterial:x.isRawShaderMaterial===!0,glslVersion:x.glslVersion,precision:X,batching:re,batchingColor:re&&N._colorsTexture!==null,instancing:Dt,instancingColor:Dt&&N.instanceColor!==null,instancingMorph:Dt&&N.morphTexture!==null,outputColorSpace:yt===null?i.outputColorSpace:yt.isXRRenderTarget===!0?yt.texture.colorSpace:jt.workingColorSpace,alphaToCoverage:!!x.alphaToCoverage,map:Ct,matcap:ee,envMap:oe,envMapMode:oe&&G.mapping,envMapPMREM:Yt,envMapMaxLod:Yt?Wt.length-1:null,envMapSize:Yt?Wt[0].width:null,aoMap:ze,lightMap:_e,bumpMap:pi,normalMap:pe,displacementMap:ki,emissiveMap:He,normalMapObjectSpace:pe&&x.normalMapType===Q0,normalMapTangentSpace:pe&&x.normalMapType===Vh,packedNormalMap:pe&&x.normalMapType===Vh&&by(x.normalMap.format),metalnessMap:oi,roughnessMap:mi,anisotropy:gi,anisotropyMap:Ht,clearcoat:D,clearcoatMap:A,clearcoatNormalMap:_,clearcoatRoughnessMap:O,diffuseRoughness:yi,diffuseRoughnessMap:it,dispersion:me,retroreflection:ge,iridescence:ut,iridescenceMap:J,iridescenceThicknessMap:lt,sheen:Re,sheenColorMap:dt,sheenRoughnessMap:Y,specularMap:Z,specularColorMap:ct,specularIntensityMap:St,transmission:Lt,transmissionMap:I,thicknessMap:q,gradientMap:nt,opaque:x.transparent===!1&&x.blending===Gs&&x.alphaToCoverage===!1,alphaMap:at,alphaTest:gt,alphaHash:xt,combine:x.combine,mapUv:Ct&&p(x.map.channel),aoMapUv:ze&&p(x.aoMap.channel),lightMapUv:_e&&p(x.lightMap.channel),bumpMapUv:pi&&p(x.bumpMap.channel),normalMapUv:pe&&p(x.normalMap.channel),displacementMapUv:ki&&p(x.displacementMap.channel),emissiveMapUv:He&&p(x.emissiveMap.channel),metalnessMapUv:oi&&p(x.metalnessMap.channel),roughnessMapUv:mi&&p(x.roughnessMap.channel),anisotropyMapUv:Ht&&p(x.anisotropyMap.channel),clearcoatMapUv:A&&p(x.clearcoatMap.channel),clearcoatNormalMapUv:_&&p(x.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:O&&p(x.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:it&&p(x.diffuseRoughnessMap.channel),iridescenceMapUv:J&&p(x.iridescenceMap.channel),iridescenceThicknessMapUv:lt&&p(x.iridescenceThicknessMap.channel),sheenColorMapUv:dt&&p(x.sheenColorMap.channel),sheenRoughnessMapUv:Y&&p(x.sheenRoughnessMap.channel),specularMapUv:Z&&p(x.specularMap.channel),specularColorMapUv:ct&&p(x.specularColorMap.channel),specularIntensityMapUv:St&&p(x.specularIntensityMap.channel),transmissionMapUv:I&&p(x.transmissionMap.channel),thicknessMapUv:q&&p(x.thicknessMap.channel),alphaMapUv:at&&p(x.alphaMap.channel),vertexTangents:!!H.attributes.tangent&&(pe||gi),vertexNormals:!!H.attributes.normal,vertexColors:x.vertexColors,vertexAlphas:x.vertexColors===!0&&!!H.attributes.color&&H.attributes.color.itemSize===4,pointsUvs:N.isPoints===!0&&!!H.attributes.uv&&(Ct||at),fog:!!L,useFog:x.fog===!0,fogExp2:!!L&&L.isFogExp2,flatShading:x.wireframe===!1&&(x.flatShading===!0||H.attributes.normal===void 0&&pe===!1&&(x.isMeshLambertMaterial||x.isMeshPhongMaterial||x.isMeshStandardMaterial||x.isMeshPhysicalMaterial)),sizeAttenuation:x.sizeAttenuation===!0,logarithmicDepthBuffer:f,reversedDepthBuffer:rt,skinning:N.isSkinnedMesh===!0,hasPositionAttribute:H.attributes.position!==void 0,morphTargets:H.morphAttributes.position!==void 0,morphNormals:H.morphAttributes.normal!==void 0,morphColors:H.morphAttributes.color!==void 0,morphTargetsCount:_t,morphTextureStride:tt,numSunLights:T.sun.length,numDirLights:T.directional.length,numPointLights:T.point.length,numSpotLights:T.spot.length,numSpotLightMaps:T.spotLightMap.length,numRectAreaLights:T.rectArea.length,numHemiLights:T.hemi.length,numSunLightShadows:T.sunShadowMap.length,numDirLightShadows:T.directionalShadowMap.length,numPointLightShadows:T.pointShadowMap.length,numSpotLightShadows:T.spotShadowMap.length,numSpotLightShadowsWithMaps:T.numSpotLightShadowsWithMaps,numLightProbeGrids:z.filter(bt=>bt.texture!==null).length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:x.dithering,shadowMapEnabled:i.shadowMap.enabled&&C.length>0,shadowMapType:i.shadowMap.type,toneMapping:st,decodeVideoTexture:Ct&&x.map.isVideoTexture===!0&&jt.getTransfer(x.map.colorSpace)===ae,decodeVideoTextureEmissive:He&&x.emissiveMap.isVideoTexture===!0&&jt.getTransfer(x.emissiveMap.colorSpace)===ae,premultipliedAlpha:x.premultipliedAlpha,doubleSided:x.side===Si,flipSided:x.side===ni,useDepthPacking:x.depthPacking>=0,depthPacking:x.depthPacking||0,index0AttributeName:x.index0AttributeName,extensionClipCullDistance:Nt&&x.extensions.clipCullDistance===!0&&e.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Nt&&x.extensions.multiDraw===!0||re)&&e.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:e.has("KHR_parallel_shader_compile"),customProgramCacheKey:x.customProgramCacheKey()};return It.vertexUv1s=l.has(1),It.vertexUv2s=l.has(2),It.vertexUv3s=l.has(3),l.clear(),It}function y(x){let T=[];if(x.shaderID?T.push(x.shaderID):(T.push(x.customVertexShaderID),T.push(x.customFragmentShaderID)),x.defines!==void 0)for(let C in x.defines)T.push(C),T.push(x.defines[C]);return x.isRawShaderMaterial===!1&&(m(T,x),g(T,x)),T.push(x.customProgramCacheKey),T.join()}function m(x,T){x.push(T.precision),x.push(T.outputColorSpace),x.push(T.envMapMode),x.push(T.envMapPMREM),x.push(T.envMapMaxLod),x.push(T.envMapSize),x.push(T.mapUv),x.push(T.alphaMapUv),x.push(T.lightMapUv),x.push(T.aoMapUv),x.push(T.bumpMapUv),x.push(T.normalMapUv),x.push(T.displacementMapUv),x.push(T.emissiveMapUv),x.push(T.metalnessMapUv),x.push(T.roughnessMapUv),x.push(T.anisotropyMapUv),x.push(T.clearcoatMapUv),x.push(T.clearcoatNormalMapUv),x.push(T.clearcoatRoughnessMapUv),x.push(T.diffuseRoughnessMapUv),x.push(T.iridescenceMapUv),x.push(T.iridescenceThicknessMapUv),x.push(T.sheenColorMapUv),x.push(T.sheenRoughnessMapUv),x.push(T.specularMapUv),x.push(T.specularColorMapUv),x.push(T.specularIntensityMapUv),x.push(T.transmissionMapUv),x.push(T.thicknessMapUv),x.push(T.combine),x.push(T.fogExp2),x.push(T.sizeAttenuation),x.push(T.morphTargetsCount),x.push(T.numSunLights),x.push(T.numDirLights),x.push(T.numPointLights),x.push(T.numSpotLights),x.push(T.numSpotLightMaps),x.push(T.numHemiLights),x.push(T.numRectAreaLights),x.push(T.numSunLightShadows),x.push(T.numDirLightShadows),x.push(T.numPointLightShadows),x.push(T.numSpotLightShadows),x.push(T.numSpotLightShadowsWithMaps),x.push(T.numLightProbeGrids),x.push(T.shadowMapType),x.push(T.toneMapping),x.push(T.numClippingPlanes),x.push(T.numClipIntersection),x.push(T.depthPacking)}function g(x,T){r.disableAll(),T.instancing&&r.enable(0),T.instancingColor&&r.enable(1),T.instancingMorph&&r.enable(2),T.matcap&&r.enable(3),T.envMap&&r.enable(4),T.normalMapObjectSpace&&r.enable(5),T.normalMapTangentSpace&&r.enable(6),T.clearcoat&&r.enable(7),T.iridescence&&r.enable(8),T.alphaTest&&r.enable(9),T.vertexColors&&r.enable(10),T.vertexAlphas&&r.enable(11),T.vertexUv1s&&r.enable(12),T.vertexUv2s&&r.enable(13),T.vertexUv3s&&r.enable(14),T.vertexTangents&&r.enable(15),T.anisotropy&&r.enable(16),T.alphaHash&&r.enable(17),T.batching&&r.enable(18),T.dispersion&&r.enable(19),T.retroreflection&&r.enable(24),T.diffuseRoughness&&r.enable(25),T.batchingColor&&r.enable(20),T.gradientMap&&r.enable(21),T.packedNormalMap&&r.enable(22),T.vertexNormals&&r.enable(23),x.push(r.mask),r.disableAll(),T.fog&&r.enable(0),T.useFog&&r.enable(1),T.flatShading&&r.enable(2),T.logarithmicDepthBuffer&&r.enable(3),T.reversedDepthBuffer&&r.enable(4),T.skinning&&r.enable(5),T.morphTargets&&r.enable(6),T.morphNormals&&r.enable(7),T.morphColors&&r.enable(8),T.premultipliedAlpha&&r.enable(9),T.shadowMapEnabled&&r.enable(10),T.doubleSided&&r.enable(11),T.flipSided&&r.enable(12),T.useDepthPacking&&r.enable(13),T.dithering&&r.enable(14),T.transmission&&r.enable(15),T.sheen&&r.enable(16),T.opaque&&r.enable(17),T.pointsUvs&&r.enable(18),T.decodeVideoTexture&&r.enable(19),T.decodeVideoTextureEmissive&&r.enable(20),T.alphaToCoverage&&r.enable(21),T.numLightProbeGrids>0&&r.enable(22),T.hasPositionAttribute&&r.enable(23),x.push(r.mask)}function M(x){let T=d[x.type],C;if(T){let R=an[T];C=gu.clone(R.uniforms)}else C=x.uniforms;return C}function E(x,T){let C=c.get(T);return C!==void 0?++C.usedTimes:(C=new yy(i,T,x,s),h.push(C),c.set(T,C)),C}function b(x){if(--x.usedTimes===0){let T=h.indexOf(x);h[T]=h[h.length-1],h.pop(),c.delete(x.cacheKey),x.destroy()}}function w(x){o.remove(x)}function v(){o.dispose()}return{getParameters:u,getProgramCacheKey:y,getUniforms:M,acquireProgram:E,releaseProgram:b,releaseShaderCache:w,programs:h,dispose:v}}function _y(){let i=new WeakMap;function t(r){return i.has(r)}function e(r){let o=i.get(r);return o===void 0&&(o={},i.set(r,o)),o}function n(r){i.delete(r)}function s(r,o,l){i.get(r)[o]=l}function a(){i=new WeakMap}return{has:t,get:e,remove:n,update:s,dispose:a}}function My(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.material.id!==t.material.id?i.material.id-t.material.id:i.materialVariant!==t.materialVariant?i.materialVariant-t.materialVariant:i.z!==t.z?i.z-t.z:i.id-t.id}function Uu(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.z!==t.z?t.z-i.z:i.id-t.id}function Ou(){let i=[],t=0,e=[],n=[],s=[];function a(){t=0,e.length=0,n.length=0,s.length=0}function r(d){let p=0;return d.isInstancedMesh&&(p+=2),d.isSkinnedMesh&&(p+=1),p}function o(d,p,u,y,m,g){let M=i[t];return M===void 0?(M={id:d.id,object:d,geometry:p,material:u,materialVariant:r(d),groupOrder:y,renderOrder:d.renderOrder,z:m,group:g},i[t]=M):(M.id=d.id,M.object=d,M.geometry=p,M.material=u,M.materialVariant=r(d),M.groupOrder=y,M.renderOrder=d.renderOrder,M.z=m,M.group=g),t++,M}function l(d,p,u,y,m,g,M){M.reversedDepth===!0&&(m=-m);let E=o(d,p,u,y,m,g);u.transmission>0?n.push(E):u.transparent===!0?s.push(E):e.push(E)}function h(d,p,u,y,m,g){let M=o(d,p,u,y,m,g);u.transmission>0?n.unshift(M):u.transparent===!0?s.unshift(M):e.unshift(M)}function c(d,p){e.length>1&&e.sort(d||My),n.length>1&&n.sort(p||Uu),s.length>1&&s.sort(p||Uu)}function f(){for(let d=t,p=i.length;d<p;d++){let u=i[d];if(u.id===null)break;u.id=null,u.object=null,u.geometry=null,u.material=null,u.group=null}}return{opaque:e,transmissive:n,transparent:s,init:a,push:l,unshift:h,finish:f,sort:c}}function wy(){let i=new WeakMap;function t(n,s){let a=i.get(n),r;return a===void 0?(r=new Ou,i.set(n,[r])):s>=a.length?(r=new Ou,a.push(r)):r=a[s],r}function e(){i=new WeakMap}return{get:t,dispose:e}}function Sy(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"SunLight":case"DirectionalLight":e={direction:new U,color:new zt};break;case"SpotLight":e={position:new U,direction:new U,color:new zt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new U,color:new zt,distance:0,decay:0};break;case"HemisphereLight":e={direction:new U,skyColor:new zt,groundColor:new zt};break;case"RectAreaLight":e={color:new zt,position:new U,halfWidth:new U,halfHeight:new U};break}return i[t.id]=e,e}}}function Ty(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"SunLight":case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Jt};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Jt};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Jt,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[t.id]=e,e}}}var Ey=0;function Ay(i,t){return(t.castShadow?2:0)-(i.castShadow?2:0)+(t.map?1:0)-(i.map?1:0)}function Ry(i){let t=new Sy,e=Ty(),n={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1},ambient:[0,0,0],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0},s=new U,a=new ne,r=new ne;function o(h){let c=0,f=0,d=0,p=0,u=0,y=0,m=0,g=0,M=0,E=0,b=0,w=0,v=0,x=0,T=0,C=0;h.sort(Ay);for(let N=0,z=h.length;N<z;N++){let L=h[N],H=L.color,W=L.intensity,K=L.distance,G=null;if(L.shadow&&L.shadow.map&&(L.shadow.map.texture.format===Nn?G=L.shadow.map.texture:G=L.shadow.map.depthTexture||L.shadow.map.texture),L.isAmbientLight)c+=H.r*W,f+=H.g*W,d+=H.b*W;else if(L.isSunLight){let j=t.get(L);if(j.color.copy(L.color).multiplyScalar(L.intensity),L.castShadow){let X=L.shadow,Q=e.get(L);Q.shadowIntensity=X.intensity,Q.shadowBias=X.bias,Q.shadowNormalBias=X.normalBias,Q.shadowRadius=X.radius,Q.shadowMapSize.copy(X.mapSize).multiply(X.getFrameExtents()),n.sunShadow[u]=Q,n.sunShadowMap[u]=G;let _t=X.getViewportCount();for(let tt=0;tt<_t;tt++)n.sunShadowMatrix[y+tt]=X.getMatrix(tt),n.sunShadowCascade[y+tt]=X._cascadeData[tt];y+=_t,u++}n.sun[p]=j,p++}else if(L.isDirectionalLight){let j=t.get(L);if(j.color.copy(L.color).multiplyScalar(L.intensity),L.castShadow){let X=L.shadow,Q=e.get(L);Q.shadowIntensity=X.intensity,Q.shadowBias=X.bias,Q.shadowNormalBias=X.normalBias,Q.shadowRadius=X.radius,Q.shadowMapSize=X.mapSize,n.directionalShadow[m]=Q,n.directionalShadowMap[m]=G,n.directionalShadowMatrix[m]=L.shadow.matrix,w++}n.directional[m]=j,m++}else if(L.isSpotLight){let j=t.get(L);j.position.setFromMatrixPosition(L.matrixWorld),j.color.copy(H).multiplyScalar(W),j.distance=K,j.coneCos=Math.cos(L.angle),j.penumbraCos=Math.cos(L.angle*(1-L.penumbra)),j.decay=L.decay,n.spot[M]=j;let X=L.shadow;if(L.map&&(n.spotLightMap[T]=L.map,T++,X.updateMatrices(L),L.castShadow&&C++),n.spotLightMatrix[M]=X.matrix,L.castShadow){let Q=e.get(L);Q.shadowIntensity=X.intensity,Q.shadowBias=X.bias,Q.shadowNormalBias=X.normalBias,Q.shadowRadius=X.radius,Q.shadowMapSize=X.mapSize,n.spotShadow[M]=Q,n.spotShadowMap[M]=G,x++}M++}else if(L.isRectAreaLight){let j=t.get(L);j.color.copy(H).multiplyScalar(W),j.halfWidth.set(L.width*.5,0,0),j.halfHeight.set(0,L.height*.5,0),n.rectArea[E]=j,E++}else if(L.isPointLight){let j=t.get(L);if(j.color.copy(L.color).multiplyScalar(L.intensity),j.distance=L.distance,j.decay=L.decay,L.castShadow){let X=L.shadow,Q=e.get(L);Q.shadowIntensity=X.intensity,Q.shadowBias=X.bias,Q.shadowNormalBias=X.normalBias,Q.shadowRadius=X.radius,Q.shadowMapSize=X.mapSize,Q.shadowCameraNear=X.camera.near,Q.shadowCameraFar=X.camera.far,n.pointShadow[g]=Q,n.pointShadowMap[g]=G,n.pointShadowMatrix[g]=L.shadow.matrix,v++}n.point[g]=j,g++}else if(L.isHemisphereLight){let j=t.get(L);j.skyColor.copy(L.color).multiplyScalar(W),j.groundColor.copy(L.groundColor).multiplyScalar(W),n.hemi[b]=j,b++}}E>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=vt.LTC_FLOAT_1,n.rectAreaLTC2=vt.LTC_FLOAT_2):(n.rectAreaLTC1=vt.LTC_HALF_1,n.rectAreaLTC2=vt.LTC_HALF_2)),n.ambient[0]=c,n.ambient[1]=f,n.ambient[2]=d;let R=n.hash;(R.sunLength!==p||R.directionalLength!==m||R.pointLength!==g||R.spotLength!==M||R.rectAreaLength!==E||R.hemiLength!==b||R.numSunShadows!==u||R.numDirectionalShadows!==w||R.numPointShadows!==v||R.numSpotShadows!==x||R.numSpotMaps!==T)&&(n.sun.length=p,n.directional.length=m,n.spot.length=M,n.rectArea.length=E,n.point.length=g,n.hemi.length=b,n.sunShadow.length=u,n.sunShadowMap.length=u,n.sunShadowMatrix.length=y,n.sunShadowCascade.length=y,n.directionalShadow.length=w,n.directionalShadowMap.length=w,n.directionalShadowMatrix.length=w,n.pointShadow.length=v,n.pointShadowMap.length=v,n.pointShadowMatrix.length=v,n.spotShadow.length=x,n.spotShadowMap.length=x,n.spotLightMatrix.length=x+T-C,n.spotLightMap.length=T,n.numSpotLightShadowsWithMaps=C,R.sunLength=p,R.directionalLength=m,R.pointLength=g,R.spotLength=M,R.rectAreaLength=E,R.hemiLength=b,R.numSunShadows=u,R.numDirectionalShadows=w,R.numPointShadows=v,R.numSpotShadows=x,R.numSpotMaps=T,n.version=Ey++)}function l(h,c){let f=0,d=0,p=0,u=0,y=0,m=0,g=c.matrixWorldInverse;for(let M=0,E=h.length;M<E;M++){let b=h[M];if(b.isSunLight){let w=n.sun[f];w.direction.setFromMatrixPosition(b.matrixWorld),w.direction.transformDirection(g),f++}else if(b.isDirectionalLight){let w=n.directional[d];w.direction.setFromMatrixPosition(b.matrixWorld),s.setFromMatrixPosition(b.target.matrixWorld),w.direction.sub(s),w.direction.transformDirection(g),d++}else if(b.isSpotLight){let w=n.spot[u];w.position.setFromMatrixPosition(b.matrixWorld),w.position.applyMatrix4(g),w.direction.setFromMatrixPosition(b.matrixWorld),s.setFromMatrixPosition(b.target.matrixWorld),w.direction.sub(s),w.direction.transformDirection(g),u++}else if(b.isRectAreaLight){let w=n.rectArea[y];w.position.setFromMatrixPosition(b.matrixWorld),w.position.applyMatrix4(g),r.identity(),a.copy(b.matrixWorld),a.premultiply(g),r.extractRotation(a),w.halfWidth.set(b.width*.5,0,0),w.halfHeight.set(0,b.height*.5,0),w.halfWidth.applyMatrix4(r),w.halfHeight.applyMatrix4(r),y++}else if(b.isPointLight){let w=n.point[p];w.position.setFromMatrixPosition(b.matrixWorld),w.position.applyMatrix4(g),p++}else if(b.isHemisphereLight){let w=n.hemi[m];w.direction.setFromMatrixPosition(b.matrixWorld),w.direction.transformDirection(g),m++}}}return{setup:o,setupView:l,state:n}}function Fu(i){let t=new Ry(i),e=[],n=[],s=[];function a(f){c.camera=f,e.length=0,n.length=0,s.length=0}function r(f){f.isLightProbeGrid?s.push(f):e.push(f)}function o(f){n.push(f)}function l(){t.setup(e),s.sort((f,d)=>f.priority-d.priority||f.id-d.id)}function h(f){t.setupView(e,f)}let c={lightsArray:e,shadowsArray:n,lightProbeGridArray:s,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:a,state:c,setupLights:l,setupLightsView:h,pushLight:r,pushShadow:o}}function Iy(i){let t=new WeakMap;function e(s,a=0){let r=t.get(s),o;return r===void 0?(o=new Fu(i),t.set(s,[o])):a>=r.length?(o=new Fu(i),r.push(o)):o=r[a],o}function n(){t=new WeakMap}return{get:e,dispose:n}}var Cy=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Py=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution, 0.0 ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution, 0.0 ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,ky=[new U(1,0,0),new U(-1,0,0),new U(0,1,0),new U(0,-1,0),new U(0,0,1),new U(0,0,-1)],Dy=[new U(0,-1,0),new U(0,-1,0),new U(0,0,1),new U(0,0,-1),new U(0,-1,0),new U(0,-1,0)],Bu=new ne,Ya=new U,rc=new U;function Ly(i,t,e){let n=new es,s=new Jt,a=new Jt,r=new se,o=new ro,l=new oo,h={},c=e.maxTextureSize,f={[Dn]:ni,[ni]:Dn,[Si]:Si},d=new en({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Jt},radius:{value:4}},vertexShader:Cy,fragmentShader:Py}),p=d.clone();p.defines.HORIZONTAL_PASS=1;let u=new ii;u.setAttribute("position",new Se(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let y=new ye(u,d),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=La;let g=this.type;this.render=function(v,x,T){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||v.length===0)return;this.type===k0&&(Ot("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=La);let C=i.getRenderTarget(),R=i.getActiveCubeFace(),N=i.getActiveMipmapLevel(),z=i.state;z.setBlending(as),z.buffers.depth.getReversed()===!0?z.buffers.color.setClear(0,0,0,0):z.buffers.color.setClear(1,1,1,1),z.buffers.depth.setTest(!0),z.setScissorTest(!1);let L=g!==this.type;L&&x.traverse(function(H){H.material&&(Array.isArray(H.material)?H.material.forEach(W=>W.needsUpdate=!0):H.material.needsUpdate=!0)});for(let H=0,W=v.length;H<W;H++){let K=v[H],G=K.shadow;if(G===void 0){Ot("WebGLShadowMap:",K,"has no shadow.");continue}if(G.autoUpdate===!1&&G.needsUpdate===!1)continue;s.copy(G.mapSize);let j=G.getFrameExtents();s.multiply(j),a.copy(G.mapSize),(s.x>c||s.y>c)&&(s.x>c&&(a.x=Math.floor(c/j.x),s.x=a.x*j.x,G.mapSize.x=a.x),s.y>c&&(a.y=Math.floor(c/j.y),s.y=a.y*j.y,G.mapSize.y=a.y));let X=i.state.buffers.depth.getReversed();if(G.camera._reversedDepth=X,G.map===null||L===!0){if(G.map!==null&&(G.map.depthTexture!==null&&(G.map.depthTexture.dispose(),G.map.depthTexture=null),G.map.dispose()),this.type===Hs){if(K.isPointLight){Ot("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}G.map=new ui(s.x,s.y,{format:Nn,type:Hi,minFilter:Pe,magFilter:Pe,generateMipmaps:!1}),G.map.texture.name=K.name+".shadowMap",G.map.depthTexture=new yn(s.x,s.y,Ei),G.map.depthTexture.name=K.name+".shadowMapDepth",G.map.depthTexture.format=ji,G.map.depthTexture.compareFunction=null,G.map.depthTexture.minFilter=ve,G.map.depthTexture.magFilter=ve}else K.isPointLight?(G.map=new Za(s.x),G.map.depthTexture=new wa(s.x,zi)):(G.map=new ui(s.x,s.y),G.map.depthTexture=new yn(s.x,s.y,zi)),G.map.depthTexture.name=K.name+".shadowMap",G.map.depthTexture.format=ji,this.type===La?(G.map.depthTexture.compareFunction=X?Xh:Wh,G.map.depthTexture.minFilter=Pe,G.map.depthTexture.magFilter=Pe):(G.map.depthTexture.compareFunction=null,G.map.depthTexture.minFilter=ve,G.map.depthTexture.magFilter=ve);G.camera.updateProjectionMatrix()}G.map.isWebGLCubeRenderTarget!==!0&&(G.map.width!==s.x||G.map.height!==s.y)&&G.map.setSize(s.x,s.y);let Q=G.map.isWebGLCubeRenderTarget?6:G.getViewportCount();K.isPointLight!==!0&&G.updateMatrices(K,T);let _t=(G.camera.layers.mask&4294967294)!==0?G.camera.layers:T.layers;for(let tt=0;tt<Q;tt++){let Gt=G.getCamera(tt);if(K.isPointLight){let $=G.camera,mt=G.matrix,et=K.distance||$.far;et!==$.far&&($.far=et,$.updateProjectionMatrix()),Ya.setFromMatrixPosition(K.matrixWorld),$.position.copy(Ya),rc.copy($.position),rc.add(ky[tt]),$.up.copy(Dy[tt]),$.lookAt(rc),$.updateMatrixWorld(),mt.makeTranslation(-Ya.x,-Ya.y,-Ya.z),Bu.multiplyMatrices($.projectionMatrix,$.matrixWorldInverse),G._frustum.setFromProjectionMatrix(Bu,$.coordinateSystem,$.reversedDepth)}if(G.map.isWebGLCubeRenderTarget)i.setRenderTarget(G.map,tt),i.clear();else{tt===0&&(i.setRenderTarget(G.map),i.clear());let $=G.getViewport(tt);r.set(a.x*$.x,a.y*$.y,a.x*$.z,a.y*$.w),z.viewport(r)}n=G.getFrustum(tt),b(x,T,Gt,K,_t,this.type)}G.isPointLightShadow!==!0&&this.type===Hs&&M(G,T),G.needsUpdate=!1}g=this.type,m.needsUpdate=!1,i.setRenderTarget(C,R,N)};function M(v,x){let T=t.update(y);d.defines.VSM_SAMPLES!==v.blurSamples&&(d.defines.VSM_SAMPLES=v.blurSamples,p.defines.VSM_SAMPLES=v.blurSamples,d.needsUpdate=!0,p.needsUpdate=!0),v.mapPass===null?v.mapPass=new ui(s.x,s.y,{format:Nn,type:Hi}):(v.mapPass.width!==v.map.width||v.mapPass.height!==v.map.height)&&v.mapPass.setSize(v.map.width,v.map.height),d.uniforms.shadow_pass.value=v.map.depthTexture,d.uniforms.resolution.value.set(v.map.width,v.map.height),d.uniforms.radius.value=v.radius,i.setRenderTarget(v.mapPass),i.clear(),i.renderBufferDirect(x,null,T,d,y,null),p.uniforms.shadow_pass.value=v.mapPass.texture,p.uniforms.resolution.value.set(v.map.width,v.map.height),p.uniforms.radius.value=v.radius,i.setRenderTarget(v.map),i.clear(),i.renderBufferDirect(x,null,T,p,y,null)}function E(v,x,T,C){let R=null,N=T.isPointLight===!0?v.customDistanceMaterial:v.customDepthMaterial;if(N!==void 0)R=N;else if(R=T.isPointLight===!0?l:o,i.localClippingEnabled&&x.clipShadows===!0&&Array.isArray(x.clippingPlanes)&&x.clippingPlanes.length!==0||x.displacementMap&&x.displacementScale!==0||x.alphaMap&&x.alphaTest>0||x.map&&x.alphaTest>0||x.alphaToCoverage===!0){let z=R.uuid,L=x.uuid,H=h[z];H===void 0&&(H={},h[z]=H);let W=H[L];W===void 0&&(W=R.clone(),H[L]=W,x.addEventListener("dispose",w)),R=W}if(R.visible=x.visible,R.wireframe=x.wireframe,C===Hs?R.side=x.shadowSide!==null?x.shadowSide:x.side:R.side=x.shadowSide!==null?x.shadowSide:f[x.side],R.alphaMap=x.alphaMap,R.alphaTest=x.alphaToCoverage===!0?.5:x.alphaTest,R.map=x.map,R.clipShadows=x.clipShadows,R.clippingPlanes=x.clippingPlanes,R.clipIntersection=x.clipIntersection,R.displacementMap=x.displacementMap,R.displacementScale=x.displacementScale,R.displacementBias=x.displacementBias,R.wireframeLinewidth=x.wireframeLinewidth,R.linewidth=x.linewidth,T.isPointLight===!0&&R.isMeshDistanceMaterial===!0){let z=i.properties.get(R);z.light=T}return R}function b(v,x,T,C,R,N){if(v.visible===!1)return;if(v.layers.test(R)&&(v.isMesh||v.isLine||v.isPoints)&&(v.castShadow||v.receiveShadow&&N===Hs)&&(!v.frustumCulled||v.intersectsFrustum(n))){v.modelViewMatrix.multiplyMatrices(T.matrixWorldInverse,v.matrixWorld);let H=t.update(v),W=v.material;if(Array.isArray(W)){let K=H.groups;for(let G=0,j=K.length;G<j;G++){let X=K[G],Q=W[X.materialIndex];if(Q&&Q.visible){let _t=E(v,Q,C,N);v.onBeforeShadow(i,v,x,T,H,_t,X),i.renderBufferDirect(T,null,H,_t,v,X),v.onAfterShadow(i,v,x,T,H,_t,X)}}}else if(W.visible){let K=E(v,W,C,N);v.onBeforeShadow(i,v,x,T,H,K,null),i.renderBufferDirect(T,null,H,K,v,null),v.onAfterShadow(i,v,x,T,H,K,null)}}let L=v.children;for(let H=0,W=L.length;H<W;H++)b(L[H],x,T,C,R,N)}function w(v){v.target.removeEventListener("dispose",w);for(let T in h){let C=h[T],R=v.target.uuid;R in C&&(C[R].dispose(),delete C[R])}}}function Ny(i,t){function e(){let I=!1,q=new se,nt=null,at=new se(0,0,0,0);return{setMask:function(gt){nt!==gt&&!I&&(i.colorMask(gt,gt,gt,gt),nt=gt)},setLocked:function(gt){I=gt},setClear:function(gt,xt,Nt,st,Wt){Wt===!0&&(gt*=st,xt*=st,Nt*=st),q.set(gt,xt,Nt,st),at.equals(q)===!1&&(i.clearColor(gt,xt,Nt,st),at.copy(q))},reset:function(){I=!1,nt=null,at.set(-1,0,0,0)}}}function n(){let I=!1,q=!1,nt=null,at=null,gt=null;return{setReversed:function(xt){if(q!==xt){let Nt=t.get("EXT_clip_control");xt?Nt.clipControlEXT(Nt.LOWER_LEFT_EXT,Nt.ZERO_TO_ONE_EXT):Nt.clipControlEXT(Nt.LOWER_LEFT_EXT,Nt.NEGATIVE_ONE_TO_ONE_EXT),q=xt;let st=gt;gt=null,this.setClear(st)}},getReversed:function(){return q},setTest:function(xt){xt?rt(i.DEPTH_TEST):Dt(i.DEPTH_TEST)},setMask:function(xt){nt!==xt&&!I&&(i.depthMask(xt),nt=xt)},setFunc:function(xt){if(q&&(xt=cu[xt]),at!==xt){switch(xt){case Gr:i.depthFunc(i.NEVER);break;case Vr:i.depthFunc(i.ALWAYS);break;case Wr:i.depthFunc(i.LESS);break;case Ds:i.depthFunc(i.LEQUAL);break;case Xr:i.depthFunc(i.EQUAL);break;case qr:i.depthFunc(i.GEQUAL);break;case Yr:i.depthFunc(i.GREATER);break;case $r:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}at=xt}},setLocked:function(xt){I=xt},setClear:function(xt){gt!==xt&&(gt=xt,q&&(xt=1-xt),i.clearDepth(xt))},reset:function(){I=!1,nt=null,at=null,gt=null,q=!1}}}function s(){let I=!1,q=null,nt=null,at=null,gt=null,xt=null,Nt=null,st=null,Wt=null;return{setTest:function(It){I||(It?rt(i.STENCIL_TEST):Dt(i.STENCIL_TEST))},setMask:function(It){q!==It&&!I&&(i.stencilMask(It),q=It)},setFunc:function(It,bt,Xt){(nt!==It||at!==bt||gt!==Xt)&&(i.stencilFunc(It,bt,Xt),nt=It,at=bt,gt=Xt)},setOp:function(It,bt,Xt){(xt!==It||Nt!==bt||st!==Xt)&&(i.stencilOp(It,bt,Xt),xt=It,Nt=bt,st=Xt)},setLocked:function(It){I=It},setClear:function(It){Wt!==It&&(i.clearStencil(It),Wt=It)},reset:function(){I=!1,q=null,nt=null,at=null,gt=null,xt=null,Nt=null,st=null,Wt=null}}}let a=new e,r=new n,o=new s,l={},h=new WeakMap,c={},f={},d={},p=new WeakMap,u=[],y=null,m=!1,g=null,M=null,E=null,b=null,w=null,v=null,x=null,T=new zt(0,0,0),C=0,R=!1,N=null,z=null,L=null,H=null,W=null,K=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS),G=!1,j=0,X=i.getParameter(i.VERSION);X.indexOf("WebGL")!==-1?(j=parseFloat(/^WebGL (\d)/.exec(X)[1]),G=j>=1):X.indexOf("OpenGL ES")!==-1&&(j=parseFloat(/^OpenGL ES (\d)/.exec(X)[1]),G=j>=2);let Q=null,_t={},tt=i.getParameter(i.SCISSOR_BOX),Gt=i.getParameter(i.VIEWPORT),$=new se().fromArray(tt),mt=new se().fromArray(Gt);function et(I,q,nt,at){let gt=new Uint8Array(4),xt=i.createTexture();i.bindTexture(I,xt),i.texParameteri(I,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(I,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let Nt=0;Nt<nt;Nt++)I===i.TEXTURE_3D||I===i.TEXTURE_2D_ARRAY?i.texImage3D(q,0,i.RGBA,1,1,at,0,i.RGBA,i.UNSIGNED_BYTE,gt):i.texImage2D(q+Nt,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,gt);return xt}let yt={};yt[i.TEXTURE_2D]=et(i.TEXTURE_2D,i.TEXTURE_2D,1),yt[i.TEXTURE_CUBE_MAP]=et(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),yt[i.TEXTURE_2D_ARRAY]=et(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),yt[i.TEXTURE_3D]=et(i.TEXTURE_3D,i.TEXTURE_3D,1,1),a.setClear(0,0,0,1),r.setClear(1),o.setClear(0),rt(i.DEPTH_TEST),r.setFunc(Ds),pe(!1),ki(Mh),rt(i.CULL_FACE),_e(as);function rt(I){c[I]!==!0&&(i.enable(I),c[I]=!0)}function Dt(I){c[I]!==!1&&(i.disable(I),c[I]=!1)}function re(I,q){return I===i.FRAMEBUFFER?d[i.DRAW_FRAMEBUFFER]===q&&d[i.READ_FRAMEBUFFER]===q?!1:(i.bindFramebuffer(i.FRAMEBUFFER,q),d[i.DRAW_FRAMEBUFFER]=q,d[i.READ_FRAMEBUFFER]=q,!0):d[I]===q?!1:(i.bindFramebuffer(I,q),d[I]=q,!0)}function Ct(I){return I===i.FRAMEBUFFER&&(I=i.DRAW_FRAMEBUFFER),d[I]||null}function ee(I,q){let nt=u,at=!1;if(I){nt=p.get(q),nt===void 0&&(nt=[],p.set(q,nt));let gt=I.textures;if(nt.length!==gt.length||nt[0]!==i.COLOR_ATTACHMENT0){for(let xt=0,Nt=gt.length;xt<Nt;xt++)nt[xt]=i.COLOR_ATTACHMENT0+xt;nt.length=gt.length,at=!0}}else nt[0]!==i.BACK&&(nt[0]=i.BACK,at=!0);at&&i.drawBuffers(nt)}function oe(I){return y!==I?(i.useProgram(I),y=I,!0):!1}let Yt={[rs]:i.FUNC_ADD,[D0]:i.FUNC_SUBTRACT,[L0]:i.FUNC_REVERSE_SUBTRACT};Yt[N0]=i.MIN,Yt[U0]=i.MAX;let ze={[O0]:i.ZERO,[Oa]:i.ONE,[F0]:i.SRC_COLOR,[Th]:i.SRC_ALPHA,[W0]:i.SRC_ALPHA_SATURATE,[G0]:i.DST_COLOR,[z0]:i.DST_ALPHA,[B0]:i.ONE_MINUS_SRC_COLOR,[Vs]:i.ONE_MINUS_SRC_ALPHA,[V0]:i.ONE_MINUS_DST_COLOR,[H0]:i.ONE_MINUS_DST_ALPHA,[X0]:i.CONSTANT_COLOR,[q0]:i.ONE_MINUS_CONSTANT_COLOR,[Y0]:i.CONSTANT_ALPHA,[$0]:i.ONE_MINUS_CONSTANT_ALPHA};function _e(I,q,nt,at,gt,xt,Nt,st,Wt,It){if(I===as){m===!0&&(Dt(i.BLEND),m=!1);return}if(m===!1&&(rt(i.BLEND),m=!0),I!==Ua){if(I!==g||It!==R){if((M!==rs||w!==rs)&&(i.blendEquation(i.FUNC_ADD),M=rs,w=rs),It)switch(I){case Gs:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Na:i.blendFunc(i.ONE,i.ONE);break;case wh:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case Sh:i.blendFuncSeparate(i.DST_COLOR,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE);break;default:Ut("WebGLState: Invalid blending: ",I);break}else switch(I){case Gs:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Na:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE,i.ONE,i.ONE);break;case wh:Ut("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case Sh:Ut("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:Ut("WebGLState: Invalid blending: ",I);break}E=null,b=null,v=null,x=null,T.set(0,0,0),C=0,g=I,R=It}return}gt=gt||q,xt=xt||nt,Nt=Nt||at,(q!==M||gt!==w)&&(i.blendEquationSeparate(Yt[q],Yt[gt]),M=q,w=gt),(nt!==E||at!==b||xt!==v||Nt!==x)&&(i.blendFuncSeparate(ze[nt],ze[at],ze[xt],ze[Nt]),E=nt,b=at,v=xt,x=Nt),(st.equals(T)===!1||Wt!==C)&&(i.blendColor(st.r,st.g,st.b,Wt),T.copy(st),C=Wt),g=I,R=!1}function pi(I,q){I.side===Si?Dt(i.CULL_FACE):rt(i.CULL_FACE);let nt=I.side===ni;q&&(nt=!nt),pe(nt),I.blending===Gs&&I.transparent===!1?_e(as):_e(I.blending,I.blendEquation,I.blendSrc,I.blendDst,I.blendEquationAlpha,I.blendSrcAlpha,I.blendDstAlpha,I.blendColor,I.blendAlpha,I.premultipliedAlpha),r.setFunc(I.depthFunc),r.setTest(I.depthTest),r.setMask(I.depthWrite),a.setMask(I.colorWrite);let at=I.stencilWrite;o.setTest(at),at&&(o.setMask(I.stencilWriteMask),o.setFunc(I.stencilFunc,I.stencilRef,I.stencilFuncMask),o.setOp(I.stencilFail,I.stencilZFail,I.stencilZPass)),oi(I.polygonOffset,I.polygonOffsetFactor,I.polygonOffsetUnits),I.alphaToCoverage===!0?rt(i.SAMPLE_ALPHA_TO_COVERAGE):Dt(i.SAMPLE_ALPHA_TO_COVERAGE)}function pe(I){N!==I&&(I?i.frontFace(i.CW):i.frontFace(i.CCW),N=I)}function ki(I){I!==C0?(rt(i.CULL_FACE),I!==z&&(I===Mh?i.cullFace(i.BACK):I===P0?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):Dt(i.CULL_FACE),z=I}function He(I){I!==L&&(G&&i.lineWidth(I),L=I)}function oi(I,q,nt){I?(rt(i.POLYGON_OFFSET_FILL),(H!==q||W!==nt)&&(H=q,W=nt,r.getReversed()&&(q=-q,nt=-nt),i.polygonOffset(q,nt))):Dt(i.POLYGON_OFFSET_FILL)}function mi(I){I?rt(i.SCISSOR_TEST):Dt(i.SCISSOR_TEST)}function gi(I){I===void 0&&(I=i.TEXTURE0+K-1),Q!==I&&(i.activeTexture(I),Q=I)}function D(I,q,nt){nt===void 0&&(Q===null?nt=i.TEXTURE0+K-1:nt=Q);let at=_t[nt];at===void 0&&(at={type:void 0,texture:void 0},_t[nt]=at),(at.type!==I||at.texture!==q)&&(Q!==nt&&(i.activeTexture(nt),Q=nt),i.bindTexture(I,q||yt[I]),at.type=I,at.texture=q)}function yi(){let I=_t[Q];I!==void 0&&I.type!==void 0&&(i.bindTexture(I.type,null),I.type=void 0,I.texture=void 0)}function me(){try{i.compressedTexImage2D(...arguments)}catch(I){Ut("WebGLState:",I)}}function ge(){try{i.compressedTexImage3D(...arguments)}catch(I){Ut("WebGLState:",I)}}function ut(){try{i.texSubImage2D(...arguments)}catch(I){Ut("WebGLState:",I)}}function Re(){try{i.texSubImage3D(...arguments)}catch(I){Ut("WebGLState:",I)}}function Lt(){try{i.compressedTexSubImage2D(...arguments)}catch(I){Ut("WebGLState:",I)}}function Ht(){try{i.compressedTexSubImage3D(...arguments)}catch(I){Ut("WebGLState:",I)}}function A(){try{i.texStorage2D(...arguments)}catch(I){Ut("WebGLState:",I)}}function _(){try{i.texStorage3D(...arguments)}catch(I){Ut("WebGLState:",I)}}function O(){try{i.texImage2D(...arguments)}catch(I){Ut("WebGLState:",I)}}function it(){try{i.texImage3D(...arguments)}catch(I){Ut("WebGLState:",I)}}function J(I){return f[I]!==void 0?f[I]:i.getParameter(I)}function lt(I,q){f[I]!==q&&(i.pixelStorei(I,q),f[I]=q)}function dt(I){$.equals(I)===!1&&(i.scissor(I.x,I.y,I.z,I.w),$.copy(I))}function Y(I){mt.equals(I)===!1&&(i.viewport(I.x,I.y,I.z,I.w),mt.copy(I))}function Z(I,q){let nt=h.get(q);nt===void 0&&(nt=new WeakMap,h.set(q,nt));let at=nt.get(I);at===void 0&&(at=i.getUniformBlockIndex(q,I.name),i.uniformBlockBinding(q,at,at),nt.set(I,at))}function ct(I,q,nt){let gt=h.get(q).get(I);l[gt]!==nt&&(i.bindBufferBase(i.UNIFORM_BUFFER,gt,nt),l[gt]=nt)}function St(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),r.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),i.pixelStorei(i.PACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,!1),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,i.BROWSER_DEFAULT_WEBGL),i.pixelStorei(i.PACK_ROW_LENGTH,0),i.pixelStorei(i.PACK_SKIP_PIXELS,0),i.pixelStorei(i.PACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_ROW_LENGTH,0),i.pixelStorei(i.UNPACK_IMAGE_HEIGHT,0),i.pixelStorei(i.UNPACK_SKIP_PIXELS,0),i.pixelStorei(i.UNPACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_SKIP_IMAGES,0),c={},f={},Q=null,_t={},d={},l={},p=new WeakMap,u=[],y=null,m=!1,g=null,M=null,E=null,b=null,w=null,v=null,x=null,T=new zt(0,0,0),C=0,R=!1,N=null,z=null,L=null,H=null,W=null,$.set(0,0,i.canvas.width,i.canvas.height),mt.set(0,0,i.canvas.width,i.canvas.height),a.reset(),r.reset(),o.reset()}return{buffers:{color:a,depth:r,stencil:o},enable:rt,disable:Dt,bindFramebuffer:re,getBoundFramebuffer:Ct,drawBuffers:ee,useProgram:oe,setBlending:_e,setMaterial:pi,setFlipSided:pe,setCullFace:ki,setLineWidth:He,setPolygonOffset:oi,setScissorTest:mi,activeTexture:gi,bindTexture:D,unbindTexture:yi,compressedTexImage2D:me,compressedTexImage3D:ge,texImage2D:O,texImage3D:it,pixelStorei:lt,getParameter:J,updateUBOMapping:Z,uniformBlockBinding:ct,texStorage2D:A,texStorage3D:_,texSubImage2D:ut,texSubImage3D:Re,compressedTexSubImage2D:Lt,compressedTexSubImage3D:Ht,scissor:dt,viewport:Y,reset:St}}function Uy(i,t,e,n,s,a,r){let o=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),h=new Jt,c=new WeakMap,f=new Set,d,p=new WeakMap,u=new Set,y=new FinalizationRegistry(A=>u.delete(A)),m=!1;try{m=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function g(A,_){return m?new OffscreenCanvas(A,_):ma("canvas")}function M(A,_,O){let it=1,J=Ht(A);if((J.width>O||J.height>O)&&(it=O/Math.max(J.width,J.height)),it<1)if(typeof HTMLImageElement<"u"&&A instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&A instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&A instanceof ImageBitmap||typeof VideoFrame<"u"&&A instanceof VideoFrame){let lt=Math.floor(it*J.width),dt=Math.floor(it*J.height);d===void 0&&(d=g(lt,dt));let Y=_?g(lt,dt):d;return Y.width=lt,Y.height=dt,Y.getContext("2d").drawImage(A,0,0,lt,dt),Ot("WebGLRenderer: Texture has been resized from ("+J.width+"x"+J.height+") to ("+lt+"x"+dt+")."),Y}else return"data"in A&&Ot("WebGLRenderer: Image in DataTexture is too big ("+J.width+"x"+J.height+")."),A;return A}function E(A){return A.type===Ei&&(t.has("OES_texture_float_linear")===!1||t.has("EXT_color_buffer_float")===!1)?!1:A.generateMipmaps}function b(A){i.generateMipmap(A)}function w(A){return A.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:A.isWebGL3DRenderTarget?i.TEXTURE_3D:A.isWebGLArrayRenderTarget||A.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function v(A,_,O,it,J,lt=!1){if(A!==null){if(i[A]!==void 0)return i[A];Ot("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+A+"'")}let dt;it&&(dt=t.get("EXT_texture_norm16"),dt||Ot("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let Y=_;if(_===i.RED&&(O===i.FLOAT&&(Y=i.R32F),O===i.HALF_FLOAT&&(Y=i.R16F),O===i.UNSIGNED_BYTE&&(Y=i.R8),O===i.UNSIGNED_SHORT&&dt&&(Y=dt.R16_EXT),O===i.SHORT&&dt&&(Y=dt.R16_SNORM_EXT)),_===i.RED_INTEGER&&(O===i.UNSIGNED_BYTE&&(Y=i.R8UI),O===i.UNSIGNED_SHORT&&(Y=i.R16UI),O===i.UNSIGNED_INT&&(Y=i.R32UI),O===i.BYTE&&(Y=i.R8I),O===i.SHORT&&(Y=i.R16I),O===i.INT&&(Y=i.R32I)),_===i.RG&&(O===i.FLOAT&&(Y=i.RG32F),O===i.HALF_FLOAT&&(Y=i.RG16F),O===i.UNSIGNED_BYTE&&(Y=i.RG8),O===i.UNSIGNED_SHORT&&dt&&(Y=dt.RG16_EXT),O===i.SHORT&&dt&&(Y=dt.RG16_SNORM_EXT)),_===i.RG_INTEGER&&(O===i.UNSIGNED_BYTE&&(Y=i.RG8UI),O===i.UNSIGNED_SHORT&&(Y=i.RG16UI),O===i.UNSIGNED_INT&&(Y=i.RG32UI),O===i.BYTE&&(Y=i.RG8I),O===i.SHORT&&(Y=i.RG16I),O===i.INT&&(Y=i.RG32I)),_===i.RGB_INTEGER&&(O===i.UNSIGNED_BYTE&&(Y=i.RGB8UI),O===i.UNSIGNED_SHORT&&(Y=i.RGB16UI),O===i.UNSIGNED_INT&&(Y=i.RGB32UI),O===i.BYTE&&(Y=i.RGB8I),O===i.SHORT&&(Y=i.RGB16I),O===i.INT&&(Y=i.RGB32I)),_===i.RGBA_INTEGER&&(O===i.UNSIGNED_BYTE&&(Y=i.RGBA8UI),O===i.UNSIGNED_SHORT&&(Y=i.RGBA16UI),O===i.UNSIGNED_INT&&(Y=i.RGBA32UI),O===i.BYTE&&(Y=i.RGBA8I),O===i.SHORT&&(Y=i.RGBA16I),O===i.INT&&(Y=i.RGBA32I)),_===i.RGB&&(O===i.UNSIGNED_SHORT&&dt&&(Y=dt.RGB16_EXT),O===i.SHORT&&dt&&(Y=dt.RGB16_SNORM_EXT),O===i.UNSIGNED_INT_5_9_9_9_REV&&(Y=i.RGB9_E5),O===i.UNSIGNED_INT_10F_11F_11F_REV&&(Y=i.R11F_G11F_B10F)),_===i.RGBA){let Z=lt?fa:jt.getTransfer(J);O===i.FLOAT&&(Y=i.RGBA32F),O===i.HALF_FLOAT&&(Y=i.RGBA16F),O===i.UNSIGNED_BYTE&&(Y=Z===ae?i.SRGB8_ALPHA8:i.RGBA8),O===i.UNSIGNED_SHORT&&dt&&(Y=dt.RGBA16_EXT),O===i.SHORT&&dt&&(Y=dt.RGBA16_SNORM_EXT),O===i.UNSIGNED_SHORT_4_4_4_4&&(Y=i.RGBA4),O===i.UNSIGNED_SHORT_5_5_5_1&&(Y=i.RGB5_A1)}return(Y===i.R16F||Y===i.R32F||Y===i.RG16F||Y===i.RG32F||Y===i.RGBA16F||Y===i.RGBA32F)&&t.get("EXT_color_buffer_float"),Y}function x(A,_){let O;return A?_===null||_===zi||_===os?O=i.DEPTH24_STENCIL8:_===Ei?O=i.DEPTH32F_STENCIL8:_===Ws&&(O=i.DEPTH24_STENCIL8,Ot("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):_===null||_===zi||_===os?O=i.DEPTH_COMPONENT24:_===Ei?O=i.DEPTH_COMPONENT32F:_===Ws&&(O=i.DEPTH_COMPONENT16),O}function T(A,_){return E(A)===!0||A.isFramebufferTexture&&A.minFilter!==ve&&A.minFilter!==Pe?Math.log2(Math.max(_.width,_.height))+1:A.mipmaps.length>0?A.mipmaps.length:A.isCompressedTexture&&Array.isArray(A.image)?_.mipmaps.length:1}function C(A){let _=new WeakRef(A);n.get(A).__ref=_,u.add(_),y.register(A,_,_)}function R(A){let _=n.get(A).__ref;_!==void 0&&(u.delete(_),y.unregister(_))}function N(A){L(A.target)}function z(A){H(A.target)}function L(A){A.removeEventListener("dispose",N),R(A),K(A),A.isVideoTexture&&c.delete(A),A.isHTMLTexture&&f.delete(A)}function H(A){A.removeEventListener("dispose",z),R(A),j(A)}function W(){for(let A of u){let _=A.deref();_!==void 0&&(_.isRenderTarget===!0?H(_):L(_))}u.clear(),f.clear()}function K(A){let _=n.get(A);if(_.__webglInit===void 0)return;let O=A.source,it=p.get(O);if(it){let J=it[_.__cacheKey];J.usedTimes--,J.usedTimes===0&&G(A),Object.keys(it).length===0&&p.delete(O)}n.remove(A)}function G(A){let _=n.get(A);i.deleteTexture(_.__webglTexture);let O=A.source,it=p.get(O);delete it[_.__cacheKey],r.memory.textures--}function j(A){let _=n.get(A);_.__depthDisposeCallback&&_.__depthDisposeCallback();let O=A.depthTexture;if(O&&O.renderTarget===A&&L(O),A.isWebGLCubeRenderTarget)for(let J=0;J<6;J++){if(Array.isArray(_.__webglFramebuffer[J]))for(let lt=0;lt<_.__webglFramebuffer[J].length;lt++)i.deleteFramebuffer(_.__webglFramebuffer[J][lt]);else i.deleteFramebuffer(_.__webglFramebuffer[J]);_.__webglDepthbuffer&&i.deleteRenderbuffer(_.__webglDepthbuffer[J])}else{if(Array.isArray(_.__webglFramebuffer))for(let J=0;J<_.__webglFramebuffer.length;J++)i.deleteFramebuffer(_.__webglFramebuffer[J]);else i.deleteFramebuffer(_.__webglFramebuffer);if(_.__webglDepthbuffer&&i.deleteRenderbuffer(_.__webglDepthbuffer),_.__webglMultisampledFramebuffer&&i.deleteFramebuffer(_.__webglMultisampledFramebuffer),_.__webglColorRenderbuffer)for(let J=0;J<_.__webglColorRenderbuffer.length;J++)_.__webglColorRenderbuffer[J]&&i.deleteRenderbuffer(_.__webglColorRenderbuffer[J]);_.__webglDepthRenderbuffer&&i.deleteRenderbuffer(_.__webglDepthRenderbuffer)}let it=A.textures;for(let J=0,lt=it.length;J<lt;J++){let dt=n.get(it[J]);dt.__webglTexture&&(i.deleteTexture(dt.__webglTexture),r.memory.textures--),n.remove(it[J])}n.remove(A)}let X=0;function Q(){X=0}function _t(){return X}function tt(A){X=A}function Gt(){let A=X;return A>=s.maxTextures&&Ot("WebGLTextures: Trying to use "+(A+1)+" texture units while this GPU supports only "+s.maxTextures),X+=1,A}function $(A){let _=[];return _.push(A.wrapS),_.push(A.wrapT),_.push(A.wrapR||0),_.push(A.magFilter),_.push(A.minFilter),_.push(A.anisotropy),_.push(A.internalFormat),_.push(A.format),_.push(A.type),_.push(A.generateMipmaps),_.push(A.mipmapsAutoUpdate),_.push(A.premultiplyAlpha),_.push(A.flipY),_.push(A.unpackAlignment),_.push(A.colorSpace),_.join()}function mt(A,_){let O=n.get(A);if(A.isVideoTexture&&Re(A),A.isRenderTargetTexture===!1&&A.isExternalTexture!==!0&&A.version>0&&O.__version!==A.version){let it=A.image;if(it===null)Ot("WebGLRenderer: Texture marked for update but no image data found.");else if(it.complete===!1)Ot("WebGLRenderer: Texture marked for update but image is incomplete");else{_e(O,A,_);return}}else A.isExternalTexture&&(O.__webglTexture=A.sourceTexture?A.sourceTexture:null);e.bindTexture(i.TEXTURE_2D,O.__webglTexture,i.TEXTURE0+_)}function et(A,_){let O=n.get(A);if(A.isRenderTargetTexture===!1&&A.version>0&&O.__version!==A.version){_e(O,A,_);return}else A.isExternalTexture&&(O.__webglTexture=A.sourceTexture?A.sourceTexture:null);e.bindTexture(i.TEXTURE_2D_ARRAY,O.__webglTexture,i.TEXTURE0+_)}function yt(A,_){let O=n.get(A);if(A.isRenderTargetTexture===!1&&A.version>0&&O.__version!==A.version){_e(O,A,_);return}e.bindTexture(i.TEXTURE_3D,O.__webglTexture,i.TEXTURE0+_)}function rt(A,_){let O=n.get(A);if(A.version>0&&O.__version!==A.version){pi(O,A,_);return}e.bindTexture(i.TEXTURE_CUBE_MAP,O.__webglTexture,i.TEXTURE0+_)}let Dt={[Zr]:i.REPEAT,[Ji]:i.CLAMP_TO_EDGE,[Jr]:i.MIRRORED_REPEAT},re={[ve]:i.NEAREST,[Mo]:i.NEAREST_MIPMAP_NEAREST,[Nh]:i.NEAREST_MIPMAP_LINEAR,[Pe]:i.LINEAR,[K0]:i.LINEAR_MIPMAP_NEAREST,[bn]:i.LINEAR_MIPMAP_LINEAR},Ct={[eu]:i.NEVER,[qh]:i.ALWAYS,[iu]:i.LESS,[Wh]:i.LEQUAL,[nu]:i.EQUAL,[Xh]:i.GEQUAL,[su]:i.GREATER,[au]:i.NOTEQUAL};function ee(A,_){let O=_.magFilter,it=_.minFilter;if(_.type===Ei&&_.format!==ji&&_.format!==nn&&t.has("OES_texture_float_linear")===!1&&((O!==ve||it!==ve&&it!==Mo)&&Ki("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device. Falling back to nearest filtering."),O=ve,it=it!==ve&&it!==Pe&&_.mipmaps.length>0?Mo:ve),i.texParameteri(A,i.TEXTURE_WRAP_S,Dt[_.wrapS]),i.texParameteri(A,i.TEXTURE_WRAP_T,Dt[_.wrapT]),(A===i.TEXTURE_3D||A===i.TEXTURE_2D_ARRAY)&&i.texParameteri(A,i.TEXTURE_WRAP_R,Dt[_.wrapR]),i.texParameteri(A,i.TEXTURE_MAG_FILTER,re[O]),i.texParameteri(A,i.TEXTURE_MIN_FILTER,re[it]),_.compareFunction&&(i.texParameteri(A,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(A,i.TEXTURE_COMPARE_FUNC,Ct[_.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(_.magFilter===ve||_.minFilter!==Nh&&_.minFilter!==bn||_.type===Ei&&t.has("OES_texture_float_linear")===!1)return;if(_.anisotropy>1||n.get(_).__currentAnisotropy){let J=t.get("EXT_texture_filter_anisotropic");i.texParameterf(A,J.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(_.anisotropy,s.getMaxAnisotropy())),n.get(_).__currentAnisotropy=_.anisotropy}}}function oe(A,_){let O=!1;A.__webglInit===void 0&&(A.__webglInit=!0,_.addEventListener("dispose",N),C(_));let it=_.source,J=p.get(it);J===void 0&&(J={},p.set(it,J));let lt=$(_);if(lt!==A.__cacheKey){J[lt]===void 0&&(J[lt]={texture:i.createTexture(),usedTimes:0},r.memory.textures++,O=!0),J[lt].usedTimes++;let dt=J[A.__cacheKey];dt!==void 0&&(J[A.__cacheKey].usedTimes--,dt.usedTimes===0&&G(_)),A.__cacheKey=lt,A.__webglTexture=J[lt].texture}return O}function Yt(A,_,O){return Math.floor(Math.floor(A/O)/_)}function ze(A,_,O,it){let lt=A.updateRanges;if(lt.length===0)e.texSubImage2D(i.TEXTURE_2D,0,0,0,_.width,_.height,O,it,_.data);else{lt.sort((St,I)=>St.start-I.start);let dt=0;for(let St=1;St<lt.length;St++){let I=lt[dt],q=lt[St],nt=I.start+I.count,at=Yt(q.start,_.width,4),gt=Yt(I.start,_.width,4);q.start<=nt+1&&at===gt&&Yt(q.start+q.count-1,_.width,4)===at?I.count=Math.max(I.count,q.start+q.count-I.start):(++dt,lt[dt]=q)}lt.length=dt+1;let Y=e.getParameter(i.UNPACK_ROW_LENGTH),Z=e.getParameter(i.UNPACK_SKIP_PIXELS),ct=e.getParameter(i.UNPACK_SKIP_ROWS);e.pixelStorei(i.UNPACK_ROW_LENGTH,_.width);for(let St=0,I=lt.length;St<I;St++){let q=lt[St],nt=Math.floor(q.start/4),at=Math.ceil(q.count/4),gt=nt%_.width,xt=Math.floor(nt/_.width),Nt=at,st=1;e.pixelStorei(i.UNPACK_SKIP_PIXELS,gt),e.pixelStorei(i.UNPACK_SKIP_ROWS,xt),e.texSubImage2D(i.TEXTURE_2D,0,gt,xt,Nt,st,O,it,_.data)}A.clearUpdateRanges(),e.pixelStorei(i.UNPACK_ROW_LENGTH,Y),e.pixelStorei(i.UNPACK_SKIP_PIXELS,Z),e.pixelStorei(i.UNPACK_SKIP_ROWS,ct)}}function _e(A,_,O){let it=i.TEXTURE_2D;(_.isDataArrayTexture||_.isCompressedArrayTexture)&&(it=i.TEXTURE_2D_ARRAY),_.isData3DTexture&&(it=i.TEXTURE_3D);let J=oe(A,_),lt=_.source;e.bindTexture(it,A.__webglTexture,i.TEXTURE0+O);let dt=n.get(lt);if(lt.version!==dt.__version||J===!0){if(e.activeTexture(i.TEXTURE0+O),(typeof ImageBitmap<"u"&&_.image instanceof ImageBitmap)===!1){let st=jt.getPrimaries(jt.workingColorSpace),Wt=_.colorSpace===si?null:jt.getPrimaries(_.colorSpace),It=_.colorSpace===si||st===Wt?i.NONE:i.BROWSER_DEFAULT_WEBGL;e.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,_.flipY),e.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,_.premultiplyAlpha),e.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,It)}e.pixelStorei(i.UNPACK_ALIGNMENT,_.unpackAlignment);let Z=M(_.image,!1,s.maxTextureSize);Z=Lt(_,Z);let ct=a.convert(_.format,_.colorSpace),St=a.convert(_.type),I=v(_.internalFormat,ct,St,_.normalized,_.colorSpace,_.isVideoTexture);ee(it,_);let q,nt=_.mipmaps,at=_.isVideoTexture!==!0,gt=dt.__version===void 0||J===!0,xt=lt.dataReady,Nt=T(_,Z);if(_.isDepthTexture)I=x(_.format===nn,_.type),gt&&(at?e.texStorage2D(i.TEXTURE_2D,1,I,Z.width,Z.height):e.texImage2D(i.TEXTURE_2D,0,I,Z.width,Z.height,0,ct,St,null));else if(_.isDataTexture)if(nt.length>0){at&&gt&&e.texStorage2D(i.TEXTURE_2D,Nt,I,nt[0].width,nt[0].height);for(let st=0,Wt=nt.length;st<Wt;st++)q=nt[st],at?xt&&e.texSubImage2D(i.TEXTURE_2D,st,0,0,q.width,q.height,ct,St,q.data):e.texImage2D(i.TEXTURE_2D,st,I,q.width,q.height,0,ct,St,q.data);_.generateMipmaps=!1}else at?(gt&&e.texStorage2D(i.TEXTURE_2D,Nt,I,Z.width,Z.height),xt&&ze(_,Z,ct,St)):e.texImage2D(i.TEXTURE_2D,0,I,Z.width,Z.height,0,ct,St,Z.data);else if(_.isCompressedTexture)if(_.isCompressedArrayTexture){at&&gt&&e.texStorage3D(i.TEXTURE_2D_ARRAY,Nt,I,nt[0].width,nt[0].height,Z.depth);for(let st=0,Wt=nt.length;st<Wt;st++)if(q=nt[st],_.format!==Gi)if(ct!==null)if(at){if(xt)if(_.layerUpdates.size>0){let It=Qh(q.width,q.height,_.format,_.type);for(let bt of _.layerUpdates){let Xt=q.data.subarray(bt*It/q.data.BYTES_PER_ELEMENT,(bt+1)*It/q.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,st,0,0,bt,q.width,q.height,1,ct,Xt)}}else e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,st,0,0,0,q.width,q.height,Z.depth,ct,q.data)}else e.compressedTexImage3D(i.TEXTURE_2D_ARRAY,st,I,q.width,q.height,Z.depth,0,q.data,0,0);else Ot("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else at?xt&&e.texSubImage3D(i.TEXTURE_2D_ARRAY,st,0,0,0,q.width,q.height,Z.depth,ct,St,q.data):e.texImage3D(i.TEXTURE_2D_ARRAY,st,I,q.width,q.height,Z.depth,0,ct,St,q.data);_.layerUpdates.size>0&&_.clearLayerUpdates()}else{at&&gt&&e.texStorage2D(i.TEXTURE_2D,Nt,I,nt[0].width,nt[0].height);for(let st=0,Wt=nt.length;st<Wt;st++)q=nt[st],_.format!==Gi?ct!==null?at?xt&&e.compressedTexSubImage2D(i.TEXTURE_2D,st,0,0,q.width,q.height,ct,q.data):e.compressedTexImage2D(i.TEXTURE_2D,st,I,q.width,q.height,0,q.data):Ot("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):at?xt&&e.texSubImage2D(i.TEXTURE_2D,st,0,0,q.width,q.height,ct,St,q.data):e.texImage2D(i.TEXTURE_2D,st,I,q.width,q.height,0,ct,St,q.data)}else if(_.isDataArrayTexture)if(at){if(gt&&e.texStorage3D(i.TEXTURE_2D_ARRAY,Nt,I,Z.width,Z.height,Z.depth),xt)if(_.layerUpdates.size>0){let st=Qh(Z.width,Z.height,_.format,_.type);for(let Wt of _.layerUpdates){let It=Z.data.subarray(Wt*st/Z.data.BYTES_PER_ELEMENT,(Wt+1)*st/Z.data.BYTES_PER_ELEMENT);e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,Wt,Z.width,Z.height,1,ct,St,It)}_.clearLayerUpdates()}else e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,Z.width,Z.height,Z.depth,ct,St,Z.data)}else e.texImage3D(i.TEXTURE_2D_ARRAY,0,I,Z.width,Z.height,Z.depth,0,ct,St,Z.data);else if(_.isData3DTexture)at?(gt&&e.texStorage3D(i.TEXTURE_3D,Nt,I,Z.width,Z.height,Z.depth),xt&&e.texSubImage3D(i.TEXTURE_3D,0,0,0,0,Z.width,Z.height,Z.depth,ct,St,Z.data)):e.texImage3D(i.TEXTURE_3D,0,I,Z.width,Z.height,Z.depth,0,ct,St,Z.data);else if(_.isFramebufferTexture){if(gt)if(at)e.texStorage2D(i.TEXTURE_2D,Nt,I,Z.width,Z.height);else{let st=Z.width,Wt=Z.height;for(let It=0;It<Nt;It++)e.texImage2D(i.TEXTURE_2D,It,I,st,Wt,0,ct,St,null),st>>=1,Wt>>=1}}else if(_.isHTMLTexture){if(typeof i.texElementSubImage2D=="function"){let st=i.canvas;if(st.getAttribute("content")!=="drawable"&&st.setAttribute("content","drawable"),Z.hasAttribute("drawable")||Z.setAttribute("drawable",""),Z.parentNode!==st){st.appendChild(Z),f.add(_),st.onpaint=Xt=>{let Te=Xt.changedElements;for(let Di of f)Te.includes(Di.image)&&(Di.needsUpdate=!0)},st.requestPaint();return}let Wt;try{Wt=st.getElementImageDefaultSize(Z)}catch(Xt){if(Xt.name!=="InvalidStateError")throw Xt;st.requestPaint();return}let It=Math.ceil(Wt.width),bt=Math.ceil(Wt.height);if(It===0||bt===0)return;(gt||A.__width!==It||A.__height!==bt)&&(e.texImage2D(i.TEXTURE_2D,0,i.RGBA8,It,bt,0,i.RGBA,i.UNSIGNED_BYTE,null),A.__width=It,A.__height=bt),i.texElementSubImage2D(i.TEXTURE_2D,0,0,0,Z,{width:It,height:bt}),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE)}}else if(nt.length>0){if(at&&gt){let st=Ht(nt[0]);e.texStorage2D(i.TEXTURE_2D,Nt,I,st.width,st.height)}for(let st=0,Wt=nt.length;st<Wt;st++)q=nt[st],at?xt&&e.texSubImage2D(i.TEXTURE_2D,st,0,0,ct,St,q):e.texImage2D(i.TEXTURE_2D,st,I,ct,St,q);_.generateMipmaps=!1}else if(at){if(gt){let st=Ht(Z);e.texStorage2D(i.TEXTURE_2D,Nt,I,st.width,st.height)}xt&&e.texSubImage2D(i.TEXTURE_2D,0,0,0,ct,St,Z)}else e.texImage2D(i.TEXTURE_2D,0,I,ct,St,Z);E(_)&&_.mipmapsAutoUpdate===!0&&b(it),dt.__version=lt.version,_.onUpdate&&_.onUpdate(_)}A.__version=_.version}function pi(A,_,O){if(_.image.length!==6)return;let it=oe(A,_),J=_.source;e.bindTexture(i.TEXTURE_CUBE_MAP,A.__webglTexture,i.TEXTURE0+O);let lt=n.get(J);if(J.version!==lt.__version||it===!0){e.activeTexture(i.TEXTURE0+O);let dt=jt.getPrimaries(jt.workingColorSpace),Y=_.colorSpace===si?null:jt.getPrimaries(_.colorSpace),Z=_.colorSpace===si||dt===Y?i.NONE:i.BROWSER_DEFAULT_WEBGL;e.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,_.flipY),e.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,_.premultiplyAlpha),e.pixelStorei(i.UNPACK_ALIGNMENT,_.unpackAlignment),e.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,Z);let ct=_.isCompressedTexture||_.image[0].isCompressedTexture,St=_.image[0]&&_.image[0].isDataTexture,I=[];for(let bt=0;bt<6;bt++)!ct&&!St?I[bt]=M(_.image[bt],!0,s.maxCubemapSize):I[bt]=St?_.image[bt].image:_.image[bt],I[bt]=Lt(_,I[bt]);let q=I[0],nt=a.convert(_.format,_.colorSpace),at=a.convert(_.type),gt=v(_.internalFormat,nt,at,_.normalized,_.colorSpace),xt=_.isVideoTexture!==!0,Nt=lt.__version===void 0||it===!0,st=J.dataReady,Wt=T(_,q);ee(i.TEXTURE_CUBE_MAP,_);let It;if(_.isDepthTexture){if(gt=x(_.format===nn,_.type),Nt)if(xt)e.texStorage2D(i.TEXTURE_CUBE_MAP,1,gt,q.width,q.height);else for(let bt=0;bt<6;bt++)e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,0,gt,q.width,q.height,0,nt,at,null)}else if(ct){xt&&Nt&&e.texStorage2D(i.TEXTURE_CUBE_MAP,Wt,gt,q.width,q.height);for(let bt=0;bt<6;bt++){It=I[bt].mipmaps;for(let Xt=0;Xt<It.length;Xt++){let Te=It[Xt];_.format!==Gi?nt!==null?xt?st&&e.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,Xt,0,0,Te.width,Te.height,nt,Te.data):e.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,Xt,gt,Te.width,Te.height,0,Te.data):Ot("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):xt?st&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,Xt,0,0,Te.width,Te.height,nt,at,Te.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,Xt,gt,Te.width,Te.height,0,nt,at,Te.data)}}}else{if(It=_.mipmaps,xt&&Nt){It.length>0&&Wt++;let bt=Ht(I[0]);e.texStorage2D(i.TEXTURE_CUBE_MAP,Wt,gt,bt.width,bt.height)}for(let bt=0;bt<6;bt++)if(St){xt?st&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,0,0,0,I[bt].width,I[bt].height,nt,at,I[bt].data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,0,gt,I[bt].width,I[bt].height,0,nt,at,I[bt].data);for(let Xt=0;Xt<It.length;Xt++){let Di=It[Xt].image[bt].image;xt?st&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,Xt+1,0,0,Di.width,Di.height,nt,at,Di.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,Xt+1,gt,Di.width,Di.height,0,nt,at,Di.data)}}else{xt?st&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,0,0,0,nt,at,I[bt]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,0,gt,nt,at,I[bt]);for(let Xt=0;Xt<It.length;Xt++){let Te=It[Xt];xt?st&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,Xt+1,0,0,nt,at,Te.image[bt]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,Xt+1,gt,nt,at,Te.image[bt])}}}E(_)&&_.mipmapsAutoUpdate===!0&&b(i.TEXTURE_CUBE_MAP),lt.__version=J.version,_.onUpdate&&_.onUpdate(_)}A.__version=_.version}function pe(A,_,O,it,J,lt){let dt=a.convert(O.format,O.colorSpace),Y=a.convert(O.type),Z=v(O.internalFormat,dt,Y,O.normalized,O.colorSpace),ct=n.get(_),St=n.get(O);if(St.__renderTarget=_,!ct.__hasExternalTextures){let I=Math.max(1,_.width>>lt),q=Math.max(1,_.height>>lt);J===i.TEXTURE_3D||J===i.TEXTURE_2D_ARRAY?e.texImage3D(J,lt,Z,I,q,_.depth,0,dt,Y,null):e.texImage2D(J,lt,Z,I,q,0,dt,Y,null)}e.bindFramebuffer(i.FRAMEBUFFER,A),ut(_)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,it,J,St.__webglTexture,0,ge(_)):(J===i.TEXTURE_2D||J>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&J<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,it,J,St.__webglTexture,lt),e.bindFramebuffer(i.FRAMEBUFFER,null)}function ki(A,_,O){if(i.bindRenderbuffer(i.RENDERBUFFER,A),_.depthBuffer){let it=_.depthTexture,J=it&&it.isDepthTexture?it.type:null,lt=x(_.stencilBuffer,J),dt=_.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;ut(_)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,ge(_),lt,_.width,_.height):O?i.renderbufferStorageMultisample(i.RENDERBUFFER,ge(_),lt,_.width,_.height):i.renderbufferStorage(i.RENDERBUFFER,lt,_.width,_.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,dt,i.RENDERBUFFER,A)}else{let it=_.textures;for(let J=0;J<it.length;J++){let lt=it[J],dt=a.convert(lt.format,lt.colorSpace),Y=a.convert(lt.type),Z=v(lt.internalFormat,dt,Y,lt.normalized,lt.colorSpace);ut(_)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,ge(_),Z,_.width,_.height):O?i.renderbufferStorageMultisample(i.RENDERBUFFER,ge(_),Z,_.width,_.height):i.renderbufferStorage(i.RENDERBUFFER,Z,_.width,_.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function He(A,_,O){let it=_.isWebGLCubeRenderTarget===!0;if(e.bindFramebuffer(i.FRAMEBUFFER,A),!(_.depthTexture&&_.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let J=n.get(_.depthTexture);J.__renderTarget=_;let lt=it?_.depthTexture.image[0]:_.depthTexture.image;(!J.__webglTexture||lt.width!==_.width||lt.height!==_.height)&&(lt.width=_.width,lt.height=_.height,_.depthTexture.needsUpdate=!0),it?rt(_.depthTexture,0):mt(_.depthTexture,0);let dt=J.__webglTexture,Y=ge(_),Z=it?i.TEXTURE_CUBE_MAP_POSITIVE_X+O:i.TEXTURE_2D,ct=_.depthTexture.format===nn?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;if(_.depthTexture.format===ji)ut(_)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,ct,Z,dt,0,Y):i.framebufferTexture2D(i.FRAMEBUFFER,ct,Z,dt,0);else if(_.depthTexture.format===nn)ut(_)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,ct,Z,dt,0,Y):i.framebufferTexture2D(i.FRAMEBUFFER,ct,Z,dt,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function oi(A){let _=n.get(A),O=A.isWebGLCubeRenderTarget===!0;if(_.__boundDepthTexture!==A.depthTexture){let it=A.depthTexture;if(_.__depthDisposeCallback&&_.__depthDisposeCallback(),it){let J=()=>{delete _.__boundDepthTexture,delete _.__depthDisposeCallback,it.removeEventListener("dispose",J)};it.addEventListener("dispose",J),_.__depthDisposeCallback=J}_.__boundDepthTexture=it}if(A.depthTexture&&!_.__autoAllocateDepthBuffer)if(O)for(let it=0;it<6;it++)He(_.__webglFramebuffer[it],A,it);else A.texture.mipmaps.length>0?He(_.__webglFramebuffer[0],A,0):He(_.__webglFramebuffer,A,0);else if(O){_.__webglDepthbuffer=[];for(let it=0;it<6;it++)if(e.bindFramebuffer(i.FRAMEBUFFER,_.__webglFramebuffer[it]),_.__webglDepthbuffer[it]===void 0)_.__webglDepthbuffer[it]=i.createRenderbuffer(),ki(_.__webglDepthbuffer[it],A,!1);else{let J=A.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,lt=_.__webglDepthbuffer[it];i.bindRenderbuffer(i.RENDERBUFFER,lt),i.framebufferRenderbuffer(i.FRAMEBUFFER,J,i.RENDERBUFFER,lt)}}else if(A.texture.mipmaps.length>0?e.bindFramebuffer(i.FRAMEBUFFER,_.__webglFramebuffer[0]):e.bindFramebuffer(i.FRAMEBUFFER,_.__webglFramebuffer),_.__webglDepthbuffer===void 0)_.__webglDepthbuffer=i.createRenderbuffer(),ki(_.__webglDepthbuffer,A,!1);else{let J=A.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,lt=_.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,lt),i.framebufferRenderbuffer(i.FRAMEBUFFER,J,i.RENDERBUFFER,lt)}e.bindFramebuffer(i.FRAMEBUFFER,null)}function mi(A,_,O){let it=n.get(A);_!==void 0&&pe(it.__webglFramebuffer,A,A.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),O!==void 0&&oi(A)}function gi(A){let _=A.texture,O=n.get(A),it=n.get(_);A.addEventListener("dispose",z),C(A);let J=A.textures,lt=A.isWebGLCubeRenderTarget===!0,dt=J.length>1;if(dt||(it.__webglTexture===void 0&&(it.__webglTexture=i.createTexture()),it.__version=_.version,r.memory.textures++),lt){O.__webglFramebuffer=[];for(let Y=0;Y<6;Y++)if(_.mipmaps.length>0){O.__webglFramebuffer[Y]=[];for(let Z=0;Z<_.mipmaps.length;Z++)O.__webglFramebuffer[Y][Z]=i.createFramebuffer()}else O.__webglFramebuffer[Y]=i.createFramebuffer()}else{if(_.mipmaps.length>0){O.__webglFramebuffer=[];for(let Y=0;Y<_.mipmaps.length;Y++)O.__webglFramebuffer[Y]=i.createFramebuffer()}else O.__webglFramebuffer=i.createFramebuffer();if(dt)for(let Y=0,Z=J.length;Y<Z;Y++){let ct=n.get(J[Y]);ct.__webglTexture===void 0&&(ct.__webglTexture=i.createTexture(),r.memory.textures++)}if(A.samples>0&&ut(A)===!1){O.__webglMultisampledFramebuffer=i.createFramebuffer(),O.__webglColorRenderbuffer=[],e.bindFramebuffer(i.FRAMEBUFFER,O.__webglMultisampledFramebuffer);for(let Y=0;Y<J.length;Y++){let Z=J[Y];O.__webglColorRenderbuffer[Y]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,O.__webglColorRenderbuffer[Y]);let ct=a.convert(Z.format,Z.colorSpace),St=a.convert(Z.type),I=v(Z.internalFormat,ct,St,Z.normalized,Z.colorSpace,A.isXRRenderTarget===!0),q=ge(A);i.renderbufferStorageMultisample(i.RENDERBUFFER,q,I,A.width,A.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+Y,i.RENDERBUFFER,O.__webglColorRenderbuffer[Y])}i.bindRenderbuffer(i.RENDERBUFFER,null),A.depthBuffer&&(O.__webglDepthRenderbuffer=i.createRenderbuffer(),ki(O.__webglDepthRenderbuffer,A,!0)),e.bindFramebuffer(i.FRAMEBUFFER,null)}}if(lt){e.bindTexture(i.TEXTURE_CUBE_MAP,it.__webglTexture),ee(i.TEXTURE_CUBE_MAP,_);for(let Y=0;Y<6;Y++)if(_.mipmaps.length>0)for(let Z=0;Z<_.mipmaps.length;Z++)pe(O.__webglFramebuffer[Y][Z],A,_,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+Y,Z);else pe(O.__webglFramebuffer[Y],A,_,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+Y,0);E(_)?b(i.TEXTURE_CUBE_MAP):_.mipmaps.length>0&&i.texParameteri(i.TEXTURE_CUBE_MAP,i.TEXTURE_MAX_LEVEL,_.mipmaps.length-1),e.unbindTexture()}else if(dt){for(let Y=0,Z=J.length;Y<Z;Y++){let ct=J[Y],St=n.get(ct),I=i.TEXTURE_2D;(A.isWebGL3DRenderTarget||A.isWebGLArrayRenderTarget)&&(I=A.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),e.bindTexture(I,St.__webglTexture),ee(I,ct),pe(O.__webglFramebuffer,A,ct,i.COLOR_ATTACHMENT0+Y,I,0),E(ct)&&b(I)}e.unbindTexture()}else{let Y=i.TEXTURE_2D;if((A.isWebGL3DRenderTarget||A.isWebGLArrayRenderTarget)&&(Y=A.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),e.bindTexture(Y,it.__webglTexture),ee(Y,_),_.mipmaps.length>0)for(let Z=0;Z<_.mipmaps.length;Z++)pe(O.__webglFramebuffer[Z],A,_,i.COLOR_ATTACHMENT0,Y,Z);else pe(O.__webglFramebuffer,A,_,i.COLOR_ATTACHMENT0,Y,0);E(_)?b(Y):_.mipmaps.length>0&&i.texParameteri(Y,i.TEXTURE_MAX_LEVEL,_.mipmaps.length-1),e.unbindTexture()}A.depthBuffer&&oi(A)}function D(A){let _=A.textures;for(let O=0,it=_.length;O<it;O++){let J=_[O];if(E(J)&&J.mipmapsAutoUpdate===!0){let lt=w(A),dt=n.get(J).__webglTexture;e.bindTexture(lt,dt),b(lt),e.unbindTexture()}}}let yi=[];function me(A){if(A.samples>0){if(ut(A)===!1){let _=A.textures,O=A.width,it=A.height,J=i.COLOR_BUFFER_BIT,lt=A.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,dt=n.get(A),Y=_.length>1;if(Y)for(let ct=0;ct<_.length;ct++)e.bindFramebuffer(i.FRAMEBUFFER,dt.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+ct,i.RENDERBUFFER,null),e.bindFramebuffer(i.FRAMEBUFFER,dt.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+ct,i.TEXTURE_2D,null,0);e.bindFramebuffer(i.READ_FRAMEBUFFER,dt.__webglMultisampledFramebuffer),A.texture.mipmaps.length>0?e.bindFramebuffer(i.DRAW_FRAMEBUFFER,dt.__webglFramebuffer[0]):e.bindFramebuffer(i.DRAW_FRAMEBUFFER,dt.__webglFramebuffer);for(let ct=0;ct<_.length;ct++){if(A.resolveDepthBuffer&&(A.depthBuffer&&(J|=i.DEPTH_BUFFER_BIT),A.stencilBuffer&&A.resolveStencilBuffer&&(J|=i.STENCIL_BUFFER_BIT)),Y){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,dt.__webglColorRenderbuffer[ct]);let St=n.get(_[ct]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,St,0)}i.blitFramebuffer(0,0,O,it,0,0,O,it,J,i.NEAREST),l===!0&&(yi.length=0,yi.push(i.COLOR_ATTACHMENT0+ct),A.depthBuffer&&A.storeMultisampledDepthBuffer===!1&&yi.push(lt),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,yi))}if(e.bindFramebuffer(i.READ_FRAMEBUFFER,null),e.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),Y)for(let ct=0;ct<_.length;ct++){e.bindFramebuffer(i.FRAMEBUFFER,dt.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+ct,i.RENDERBUFFER,dt.__webglColorRenderbuffer[ct]);let St=n.get(_[ct]).__webglTexture;e.bindFramebuffer(i.FRAMEBUFFER,dt.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+ct,i.TEXTURE_2D,St,0)}e.bindFramebuffer(i.DRAW_FRAMEBUFFER,dt.__webglMultisampledFramebuffer)}else if(A.depthBuffer&&A.storeMultisampledDepthBuffer===!1&&l){let _=A.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[_])}}}function ge(A){return Math.min(s.maxSamples,A.samples)}function ut(A){let _=n.get(A);return A.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&_.__useRenderToTexture!==!1}function Re(A){let _=r.render.frame;c.get(A)!==_&&(c.set(A,_),A.update())}function Lt(A,_){let O=A.colorSpace,it=A.format,J=A.type;return A.isCompressedTexture===!0||A.isVideoTexture===!0||O!==Qn&&O!==si&&(jt.getTransfer(O)===ae?(it!==Gi||J!==fi)&&Ot("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):Ut("WebGLTextures: Unsupported texture color space:",O)),_}function Ht(A){return typeof HTMLImageElement<"u"&&A instanceof HTMLImageElement?(h.width=A.naturalWidth||A.width,h.height=A.naturalHeight||A.height):typeof VideoFrame<"u"&&A instanceof VideoFrame?(h.width=A.displayWidth,h.height=A.displayHeight):(h.width=A.width,h.height=A.height),h}this.allocateTextureUnit=Gt,this.resetTextureUnits=Q,this.getTextureUnits=_t,this.setTextureUnits=tt,this.setTexture2D=mt,this.setTexture2DArray=et,this.setTexture3D=yt,this.setTextureCube=rt,this.rebindTextures=mi,this.setupRenderTarget=gi,this.updateRenderTargetMipmap=D,this.updateMultisampleRenderTarget=me,this.setupDepthRenderbuffer=oi,this.setupFrameBufferTexture=pe,this.useMultisampledRTT=ut,this.dispose=W}function Oy(i,t){function e(n,s=si){let a,r=jt.getTransfer(s);if(n===fi)return i.UNSIGNED_BYTE;if(n===So)return i.UNSIGNED_SHORT_4_4_4_4;if(n===To)return i.UNSIGNED_SHORT_5_5_5_1;if(n===Fh)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===Bh)return i.UNSIGNED_INT_10F_11F_11F_REV;if(n===Uh)return i.BYTE;if(n===Oh)return i.SHORT;if(n===Ws)return i.UNSIGNED_SHORT;if(n===wo)return i.INT;if(n===zi)return i.UNSIGNED_INT;if(n===Ei)return i.FLOAT;if(n===Hi)return i.HALF_FLOAT;if(n===zh)return i.ALPHA;if(n===Hh)return i.RGB;if(n===Gi)return i.RGBA;if(n===ji)return i.DEPTH_COMPONENT;if(n===nn)return i.DEPTH_STENCIL;if(n===Gh)return i.RED;if(n===Eo)return i.RED_INTEGER;if(n===Nn)return i.RG;if(n===Ao)return i.RG_INTEGER;if(n===Ro)return i.RGBA_INTEGER;if(n===za||n===Ha||n===Ga||n===Va)if(r===ae)if(a=t.get("WEBGL_compressed_texture_s3tc_srgb"),a!==null){if(n===za)return a.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===Ha)return a.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===Ga)return a.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===Va)return a.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(a=t.get("WEBGL_compressed_texture_s3tc"),a!==null){if(n===za)return a.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===Ha)return a.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===Ga)return a.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===Va)return a.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===Io||n===Co||n===Po||n===ko)if(a=t.get("WEBGL_compressed_texture_pvrtc"),a!==null){if(n===Io)return a.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===Co)return a.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Po)return a.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===ko)return a.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===Do||n===Lo||n===No||n===Uo||n===Oo||n===Wa||n===Fo)if(a=t.get("WEBGL_compressed_texture_etc"),a!==null){if(n===Do||n===Lo)return r===ae?a.COMPRESSED_SRGB8_ETC2:a.COMPRESSED_RGB8_ETC2;if(n===No)return r===ae?a.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:a.COMPRESSED_RGBA8_ETC2_EAC;if(n===Uo)return a.COMPRESSED_R11_EAC;if(n===Oo)return a.COMPRESSED_SIGNED_R11_EAC;if(n===Wa)return a.COMPRESSED_RG11_EAC;if(n===Fo)return a.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===Bo||n===zo||n===Ho||n===Go||n===Vo||n===Wo||n===Xo||n===qo||n===Yo||n===$o||n===Zo||n===Jo||n===Ko||n===jo)if(a=t.get("WEBGL_compressed_texture_astc"),a!==null){if(n===Bo)return r===ae?a.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:a.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===zo)return r===ae?a.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:a.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===Ho)return r===ae?a.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:a.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===Go)return r===ae?a.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:a.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===Vo)return r===ae?a.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:a.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===Wo)return r===ae?a.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:a.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===Xo)return r===ae?a.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:a.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===qo)return r===ae?a.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:a.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===Yo)return r===ae?a.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:a.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===$o)return r===ae?a.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:a.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===Zo)return r===ae?a.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:a.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===Jo)return r===ae?a.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:a.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===Ko)return r===ae?a.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:a.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===jo)return r===ae?a.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:a.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===Qo||n===tl||n===el)if(a=t.get("EXT_texture_compression_bptc"),a!==null){if(n===Qo)return r===ae?a.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:a.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===tl)return a.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===el)return a.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===il||n===nl||n===Xa||n===sl)if(a=t.get("EXT_texture_compression_rgtc"),a!==null){if(n===il)return a.COMPRESSED_RED_RGTC1_EXT;if(n===nl)return a.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===Xa)return a.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===sl)return a.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===os?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:e}}var Fy=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,By=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,pc=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e){if(this.texture===null){let n=new Sa(t.texture);(t.depthNear!==e.depthNear||t.depthFar!==e.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=n}}getMesh(t){if(this.texture!==null&&this.mesh===null){let e=t.cameras[0].viewport,n=new en({vertexShader:Fy,fragmentShader:By,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new ye(new Mi(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},mc=class extends Qi{constructor(t,e){super();let n=this,s=null,a=1,r=null,o="local-floor",l=1,h=null,c=null,f=null,d=null,p=null,u=null,y=typeof XRWebGLBinding<"u",m=new pc,g={},M=e.getContextAttributes(),E=null,b=null,w=[],v=[],x=new Jt,T=null,C=null,R=new Qe;R.viewport=new se;let N=new Qe;N.viewport=new se;let z=[R,N],L=new vo,H=null,W=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function($){let mt=w[$];return mt===void 0&&(mt=new Us,w[$]=mt),mt.getTargetRaySpace()},this.getControllerGrip=function($){let mt=w[$];return mt===void 0&&(mt=new Us,w[$]=mt),mt.getGripSpace()},this.getHand=function($){let mt=w[$];return mt===void 0&&(mt=new Us,w[$]=mt),mt.getHandSpace()};function K($){let mt=v.indexOf($.inputSource);if(mt===-1)return;let et=w[mt];et!==void 0&&(et.update($.inputSource,$.frame,h||r),et.dispatchEvent({type:$.type,data:$.inputSource}))}function G(){s.removeEventListener("select",K),s.removeEventListener("selectstart",K),s.removeEventListener("selectend",K),s.removeEventListener("squeeze",K),s.removeEventListener("squeezestart",K),s.removeEventListener("squeezeend",K),s.removeEventListener("end",G),s.removeEventListener("inputsourceschange",j);for(let $=0;$<w.length;$++){let mt=v[$];mt!==null&&(v[$]=null,w[$].disconnect(mt))}H=null,W=null,m.reset();for(let $ in g)delete g[$];if(t.setRenderTarget(E),p=null,d=null,f=null,s=null,b=null,Gt.stop(),n.isPresenting=!1,t.setPixelRatio(T),t.setSize(x.width,x.height,!1),C!==null){let $=C.camera;$.fov=C.fov,$.zoom=C.zoom,$.updateProjectionMatrix(),C=null}n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function($){a=$,n.isPresenting===!0&&Ot("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function($){o=$,n.isPresenting===!0&&Ot("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return h||r},this.setReferenceSpace=function($){h=$},this.getBaseLayer=function(){return d!==null?d:p},this.getBinding=function(){return f===null&&y&&(f=new XRWebGLBinding(s,e)),f},this.getFrame=function(){return u},this.getSession=function(){return s},this.setSession=async function($){if(s=$,s!==null){if(E=t.getRenderTarget(),s.addEventListener("select",K),s.addEventListener("selectstart",K),s.addEventListener("selectend",K),s.addEventListener("squeeze",K),s.addEventListener("squeezestart",K),s.addEventListener("squeezeend",K),s.addEventListener("end",G),s.addEventListener("inputsourceschange",j),M.xrCompatible!==!0&&await e.makeXRCompatible(),T=t.getPixelRatio(),t.getSize(x),y&&"createProjectionLayer"in XRWebGLBinding.prototype){let et=null,yt=null,rt=null;M.depth&&(rt=M.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,et=M.stencil?nn:ji,yt=M.stencil?os:zi);let Dt={colorFormat:e.RGBA8,depthFormat:rt,scaleFactor:a};f=this.getBinding(),d=f.createProjectionLayer(Dt),s.updateRenderState({layers:[d]}),t.setPixelRatio(1),t.setSize(d.textureWidth,d.textureHeight,!1),b=new ui(d.textureWidth,d.textureHeight,{format:Gi,type:fi,depthTexture:new yn(d.textureWidth,d.textureHeight,yt,void 0,void 0,void 0,void 0,void 0,void 0,et),stencilBuffer:M.stencil,colorSpace:t.outputColorSpace,samples:M.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let et={antialias:M.antialias,alpha:!0,depth:M.depth,stencil:M.stencil,framebufferScaleFactor:a};p=new XRWebGLLayer(s,e,et),s.updateRenderState({baseLayer:p}),t.setPixelRatio(1),t.setSize(p.framebufferWidth,p.framebufferHeight,!1),b=new ui(p.framebufferWidth,p.framebufferHeight,{format:Gi,type:fi,colorSpace:t.outputColorSpace,stencilBuffer:M.stencil,resolveDepthBuffer:p.ignoreDepthValues===!1,resolveStencilBuffer:p.ignoreDepthValues===!1,storeMultisampledDepthBuffer:p.ignoreDepthValues===!1,storeMultisampledStencilBuffer:p.ignoreDepthValues===!1})}b.isXRRenderTarget=!0,this.setFoveation(l),h=null,r=await s.requestReferenceSpace(o),Gt.setContext(s),Gt.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return m.getDepthTexture()};function j($){for(let mt=0;mt<$.removed.length;mt++){let et=$.removed[mt],yt=v.indexOf(et);yt>=0&&(v[yt]=null,w[yt].disconnect(et))}for(let mt=0;mt<$.added.length;mt++){let et=$.added[mt],yt=v.indexOf(et);if(yt===-1){for(let Dt=0;Dt<w.length;Dt++)if(Dt>=v.length){v.push(et),yt=Dt;break}else if(v[Dt]===null){v[Dt]=et,yt=Dt;break}if(yt===-1)break}let rt=w[yt];rt&&rt.connect(et)}}function X($,mt){mt===null?$.matrixWorld.copy($.matrix):$.matrixWorld.multiplyMatrices(mt.matrixWorld,$.matrix),$.matrixWorldInverse.copy($.matrixWorld).invert()}this.updateCamera=function($){if(s===null)return;let mt=$.near,et=$.far;m.texture!==null&&(m.depthNear>0&&(mt=m.depthNear),m.depthFar>0&&(et=m.depthFar)),L.near=N.near=R.near=mt,L.far=N.far=R.far=et,(H!==L.near||W!==L.far)&&(s.updateRenderState({depthNear:L.near,depthFar:L.far}),H=L.near,W=L.far),L.layers.mask=$.layers.mask|6,R.layers.mask=L.layers.mask&-5,N.layers.mask=L.layers.mask&-3;let yt=$.parent,rt=L.cameras;X(L,yt);for(let Dt=0;Dt<rt.length;Dt++)X(rt[Dt],yt);L.projectionMatrix.copy(R.projectionMatrix),L.projectionMatrixInverse.copy(R.projectionMatrixInverse),C===null&&$.isPerspectiveCamera&&(C={camera:$,fov:$.fov,zoom:$.zoom}),Q($,L,yt)};function Q($,mt,et){et===null?$.matrix.copy(mt.matrixWorld):($.matrix.copy(et.matrixWorld),$.matrix.invert(),$.matrix.multiply(mt.matrixWorld)),$.matrix.decompose($.position,$.quaternion,$.scale),$.updateMatrixWorld(!0),$.projectionMatrix.copy(mt.projectionMatrix),$.projectionMatrixInverse.copy(mt.projectionMatrixInverse),$.isPerspectiveCamera&&($.fov=jr*2*Math.atan(1/$.projectionMatrix.elements[5]),$.zoom=1)}this.getCamera=function(){return L},this.getFoveation=function(){if(!(d===null&&p===null))return l},this.setFoveation=function($){l=$,d!==null&&(d.fixedFoveation=$),p!==null&&p.fixedFoveation!==void 0&&(p.fixedFoveation=$)},this.hasDepthSensing=function(){return m.texture!==null},this.getDepthSensingMesh=function(){return m.getMesh(L)},this.getCameraTexture=function($){return g[$]};let _t=null;function tt($,mt){if(c=mt.getViewerPose(h||r),u=mt,c!==null){let et=c.views;p!==null&&(t.setRenderTargetFramebuffer(b,p.framebuffer),t.setRenderTarget(b));let yt=!1;et.length!==L.cameras.length&&(L.cameras.length=0,yt=!0);for(let Ct=0;Ct<et.length;Ct++){let ee=et[Ct],oe=null;if(p!==null)oe=p.getViewport(ee);else{let ze=f.getViewSubImage(d,ee);oe=ze.viewport,Ct===0&&(t.setRenderTargetTextures(b,ze.colorTexture,ze.depthStencilTexture),t.setRenderTarget(b))}let Yt=z[Ct];Yt===void 0&&(Yt=new Qe,Yt.layers.enable(Ct),Yt.viewport=new se,z[Ct]=Yt),Yt.matrix.fromArray(ee.transform.matrix),Yt.matrix.decompose(Yt.position,Yt.quaternion,Yt.scale),Yt.projectionMatrix.fromArray(ee.projectionMatrix),Yt.projectionMatrixInverse.copy(Yt.projectionMatrix).invert(),Yt.viewport.set(oe.x,oe.y,oe.width,oe.height),Ct===0&&(L.matrix.copy(Yt.matrix),L.matrix.decompose(L.position,L.quaternion,L.scale)),yt===!0&&L.cameras.push(Yt)}let rt=s.enabledFeatures;if(rt&&rt.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&y){f=n.getBinding();let Ct=f.getDepthInformation(et[0]);Ct&&Ct.isValid&&Ct.texture&&m.init(Ct,s.renderState)}if(rt&&rt.includes("camera-access")&&y){t.state.unbindTexture(),f=n.getBinding();for(let Ct=0;Ct<et.length;Ct++){let ee=et[Ct].camera;if(ee){let oe=g[ee];oe||(oe=new Sa,g[ee]=oe);let Yt=f.getCameraImage(ee);oe.sourceTexture=Yt}}}}for(let et=0;et<w.length;et++){let yt=v[et],rt=w[et];yt!==null&&rt!==void 0&&rt.update(yt,mt,h||r)}_t&&_t($,mt),mt.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:mt}),u=null}let Gt=new zu;Gt.setAnimationLoop(tt),this.setAnimationLoop=function($){_t=$},this.dispose=function(){}}},zy=new ne,Ju=new Bt;Ju.set(-1,0,0,0,1,0,0,0,1);function Hy(i,t){function e(m,g){m.matrixAutoUpdate===!0&&m.updateMatrix(),g.value.copy(m.matrix)}function n(m,g){g.color.getRGB(m.fogColor.value,Jh(i)),g.isFog?(m.fogNear.value=g.near,m.fogFar.value=g.far):g.isFogExp2&&(m.fogDensity.value=g.density)}function s(m,g,M,E,b){g.isNodeMaterial?g.uniformsNeedUpdate=!1:g.isMeshBasicMaterial?a(m,g):g.isMeshLambertMaterial?(a(m,g),g.envMap&&(m.envMapIntensity.value=g.envMapIntensity)):g.isMeshToonMaterial?(a(m,g),f(m,g)):g.isMeshPhongMaterial?(a(m,g),c(m,g),g.envMap&&(m.envMapIntensity.value=g.envMapIntensity)):g.isMeshStandardMaterial?(a(m,g),d(m,g),g.isMeshPhysicalMaterial&&p(m,g,b)):g.isMeshMatcapMaterial?(a(m,g),u(m,g)):g.isMeshDepthMaterial?a(m,g):g.isMeshDistanceMaterial?(a(m,g),y(m,g)):g.isMeshNormalMaterial?a(m,g):g.isLineBasicMaterial?(r(m,g),g.isLineDashedMaterial&&o(m,g)):g.isPointsMaterial?l(m,g,M,E):g.isSpriteMaterial?h(m,g):g.isShadowMaterial?(m.color.value.copy(g.color),m.opacity.value=g.opacity):g.isShaderMaterial&&(g.uniformsNeedUpdate=!1)}function a(m,g){m.opacity.value=g.opacity,g.color&&m.diffuse.value.copy(g.color),g.emissive&&m.emissive.value.copy(g.emissive).multiplyScalar(g.emissiveIntensity),g.map&&(m.map.value=g.map,e(g.map,m.mapTransform)),g.alphaMap&&(m.alphaMap.value=g.alphaMap,e(g.alphaMap,m.alphaMapTransform)),g.bumpMap&&(m.bumpMap.value=g.bumpMap,e(g.bumpMap,m.bumpMapTransform),m.bumpScale.value=g.bumpScale,g.side===ni&&(m.bumpScale.value*=-1)),g.normalMap&&(m.normalMap.value=g.normalMap,e(g.normalMap,m.normalMapTransform),m.normalScale.value.copy(g.normalScale),g.side===ni&&m.normalScale.value.negate()),g.displacementMap&&(m.displacementMap.value=g.displacementMap,e(g.displacementMap,m.displacementMapTransform),m.displacementScale.value=g.displacementScale,m.displacementBias.value=g.displacementBias),g.emissiveMap&&(m.emissiveMap.value=g.emissiveMap,e(g.emissiveMap,m.emissiveMapTransform)),g.specularMap&&(m.specularMap.value=g.specularMap,e(g.specularMap,m.specularMapTransform)),g.alphaTest>0&&(m.alphaTest.value=g.alphaTest);let M=t.get(g),E=M.envMap,b=M.envMapRotation;E&&(m.envMap.value=E,m.envMapRotation.value.setFromMatrix4(zy.makeRotationFromEuler(b)).transpose(),E.isCubeTexture&&E.isRenderTargetTexture===!1&&m.envMapRotation.value.premultiply(Ju),m.reflectivity.value=g.reflectivity,m.ior.value=g.ior,m.refractionRatio.value=g.refractionRatio),g.lightMap&&(m.lightMap.value=g.lightMap,m.lightMapIntensity.value=g.lightMapIntensity,e(g.lightMap,m.lightMapTransform)),g.aoMap&&(m.aoMap.value=g.aoMap,m.aoMapIntensity.value=g.aoMapIntensity,e(g.aoMap,m.aoMapTransform))}function r(m,g){m.diffuse.value.copy(g.color),m.opacity.value=g.opacity,g.map&&(m.map.value=g.map,e(g.map,m.mapTransform))}function o(m,g){m.dashSize.value=g.dashSize,m.totalSize.value=g.dashSize+g.gapSize,m.scale.value=g.scale}function l(m,g,M,E){m.diffuse.value.copy(g.color),m.opacity.value=g.opacity,m.size.value=g.size*M,m.scale.value=E*.5,g.map&&(m.map.value=g.map,e(g.map,m.uvTransform)),g.alphaMap&&(m.alphaMap.value=g.alphaMap,e(g.alphaMap,m.alphaMapTransform)),g.alphaTest>0&&(m.alphaTest.value=g.alphaTest)}function h(m,g){m.diffuse.value.copy(g.color),m.opacity.value=g.opacity,m.rotation.value=g.rotation,g.map&&(m.map.value=g.map,e(g.map,m.mapTransform)),g.alphaMap&&(m.alphaMap.value=g.alphaMap,e(g.alphaMap,m.alphaMapTransform)),g.alphaTest>0&&(m.alphaTest.value=g.alphaTest)}function c(m,g){m.specular.value.copy(g.specular),m.shininess.value=Math.max(g.shininess,1e-4)}function f(m,g){g.gradientMap&&(m.gradientMap.value=g.gradientMap)}function d(m,g){m.metalness.value=g.metalness,g.metalnessMap&&(m.metalnessMap.value=g.metalnessMap,e(g.metalnessMap,m.metalnessMapTransform)),m.roughness.value=g.roughness,g.roughnessMap&&(m.roughnessMap.value=g.roughnessMap,e(g.roughnessMap,m.roughnessMapTransform)),g.envMap&&(m.envMapIntensity.value=g.envMapIntensity)}function p(m,g,M){m.ior.value=g.ior,g.diffuseRoughness>0&&(m.diffuseRoughness.value=g.diffuseRoughness,g.diffuseRoughnessMap&&(m.diffuseRoughnessMap.value=g.diffuseRoughnessMap,e(g.diffuseRoughnessMap,m.diffuseRoughnessMapTransform))),g.sheen>0&&(m.sheenColor.value.copy(g.sheenColor).multiplyScalar(g.sheen),m.sheenRoughness.value=g.sheenRoughness,g.sheenColorMap&&(m.sheenColorMap.value=g.sheenColorMap,e(g.sheenColorMap,m.sheenColorMapTransform)),g.sheenRoughnessMap&&(m.sheenRoughnessMap.value=g.sheenRoughnessMap,e(g.sheenRoughnessMap,m.sheenRoughnessMapTransform))),g.clearcoat>0&&(m.clearcoat.value=g.clearcoat,m.clearcoatRoughness.value=g.clearcoatRoughness,g.clearcoatMap&&(m.clearcoatMap.value=g.clearcoatMap,e(g.clearcoatMap,m.clearcoatMapTransform)),g.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=g.clearcoatRoughnessMap,e(g.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),g.clearcoatNormalMap&&(m.clearcoatNormalMap.value=g.clearcoatNormalMap,e(g.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(g.clearcoatNormalScale),g.side===ni&&m.clearcoatNormalScale.value.negate())),g.dispersion>0&&(m.dispersion.value=g.dispersion),g.retroreflectivity>0&&(m.retroreflectivity.value=g.retroreflectivity),g.iridescence>0&&(m.iridescence.value=g.iridescence,m.iridescenceIOR.value=g.iridescenceIOR,m.iridescenceThicknessMinimum.value=g.iridescenceThicknessMinimum,m.iridescenceThicknessMaximum.value=g.iridescenceThicknessMaximum,g.iridescenceMap&&(m.iridescenceMap.value=g.iridescenceMap,e(g.iridescenceMap,m.iridescenceMapTransform)),g.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=g.iridescenceThicknessMap,e(g.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),g.transmission>0&&(m.transmission.value=g.transmission,m.transmissionSamplerMap.value=M.texture,m.transmissionSamplerSize.value.set(M.width,M.height),g.transmissionMap&&(m.transmissionMap.value=g.transmissionMap,e(g.transmissionMap,m.transmissionMapTransform)),m.thickness.value=g.thickness,g.thicknessMap&&(m.thicknessMap.value=g.thicknessMap,e(g.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=g.attenuationDistance,m.attenuationColor.value.copy(g.attenuationColor)),g.anisotropy>0&&(m.anisotropyVector.value.set(g.anisotropy*Math.cos(g.anisotropyRotation),g.anisotropy*Math.sin(g.anisotropyRotation)),g.anisotropyMap&&(m.anisotropyMap.value=g.anisotropyMap,e(g.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=g.specularIntensity,m.specularColor.value.copy(g.specularColor),g.specularColorMap&&(m.specularColorMap.value=g.specularColorMap,e(g.specularColorMap,m.specularColorMapTransform)),g.specularIntensityMap&&(m.specularIntensityMap.value=g.specularIntensityMap,e(g.specularIntensityMap,m.specularIntensityMapTransform))}function u(m,g){g.matcap&&(m.matcap.value=g.matcap)}function y(m,g){let M=t.get(g).light;m.referencePosition.value.setFromMatrixPosition(M.matrixWorld),m.nearDistance.value=M.shadow.camera.near,m.farDistance.value=M.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function Gy(i,t,e,n){let s={},a={};function r(M,E){let b=E.program;n.uniformBlockBinding(M,b,s[M.id])}function o(M,E){let b=s[M.id];b===void 0&&(u(M),b=l(M),s[M.id]=b,M.addEventListener("dispose",m));let w=E.program;n.updateUBOMapping(M,w);let v=t.render.frame;a[M.id]!==v&&(h(M),a[M.id]=v)}function l(M){let E=i.createBuffer(),b=M.__size,w=M.usage;return i.bindBuffer(i.UNIFORM_BUFFER,E),i.bufferData(i.UNIFORM_BUFFER,b,w),i.bindBuffer(i.UNIFORM_BUFFER,null),E}function h(M){let E=s[M.id],b=M.uniforms,w=M.__cache;i.bindBuffer(i.UNIFORM_BUFFER,E);for(let v=0,x=b.length;v<x;v++){let T=b[v];if(Array.isArray(T))for(let C=0,R=T.length;C<R;C++)c(T[C],v,C,w);else c(T,v,0,w)}i.bindBuffer(i.UNIFORM_BUFFER,null)}function c(M,E,b,w){if(d(M,E,b,w)===!0){let v=M.__offset,x=M.value;if(Array.isArray(x)){let T=0;for(let C=0;C<x.length;C++){let R=x[C],N=y(R,!0);f(R,M.__data,T),T+=N.storage/Float32Array.BYTES_PER_ELEMENT}}else f(x,M.__data,0);i.bufferSubData(i.UNIFORM_BUFFER,v,M.__data)}}function f(M,E,b){typeof M=="number"||typeof M=="boolean"?E[b]=M:M.isMatrix3?(E[b]=M.elements[0],E[b+1]=M.elements[1],E[b+2]=M.elements[2],E[b+3]=0,E[b+4]=M.elements[3],E[b+5]=M.elements[4],E[b+6]=M.elements[5],E[b+7]=0,E[b+8]=M.elements[6],E[b+9]=M.elements[7],E[b+10]=M.elements[8],E[b+11]=0):ArrayBuffer.isView(M)?E.set(M.subarray(0,E.length-b),b):M.toArray(E,b)}function d(M,E,b,w){let v=M.value,x=E+"_"+b;if(Array.isArray(v)){w[x]===void 0&&(w[x]=[]);let T=w[x],C=!1;for(let R=0;R<v.length;R++)p(v[R],T,R)===!0&&(C=!0);return C}return p(v,w,x)}function p(M,E,b){if(E[b]===void 0)return typeof M=="number"||typeof M=="boolean"?E[b]=M:ArrayBuffer.isView(M)?E[b]=M.slice():E[b]=M.clone(),!0;{let w=E[b];if(typeof M=="number"||typeof M=="boolean"){if(w!==M)return E[b]=M,!0}else{if(ArrayBuffer.isView(M))return!0;if(w.equals(M)===!1)return w.copy(M),!0}}return!1}function u(M){let E=M.uniforms,b=0,w=16;for(let x=0,T=E.length;x<T;x++){let C=Array.isArray(E[x])?E[x]:[E[x]];for(let R=0,N=C.length;R<N;R++){let z=C[R],L=Array.isArray(z.value)?z.value:[z.value],H=Array.isArray(E[x])||Array.isArray(z.value),W=b;for(let G=0,j=L.length;G<j;G++){let X=L[G],Q=y(X,H),_t=b%w,tt=_t%Q.boundary,Gt=_t+tt;b+=tt,Gt!==0&&w-Gt<Q.storage&&(b+=w-Gt),G===0&&(W=b),b+=Q.storage}let K=z.type==="int"?Int32Array:z.type==="uint"?Uint32Array:Float32Array;z.__data=new K((b-W)/Float32Array.BYTES_PER_ELEMENT),z.__offset=W}}let v=b%w;return v>0&&(b+=w-v),M.__size=b,M.__cache={},this}function y(M,E){let b={boundary:0,storage:0};return typeof M=="number"||typeof M=="boolean"?(b.boundary=4,b.storage=4):M.isVector2?(b.boundary=8,b.storage=8):M.isVector3||M.isColor?(b.boundary=16,b.storage=12):M.isVector4?(b.boundary=16,b.storage=16):M.isMatrix3?(b.boundary=16,b.storage=48):M.isMatrix4?(b.boundary=16,b.storage=64):M.isTexture?Ot("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(M)?(b.boundary=16,b.storage=M.byteLength):Ot("WebGLRenderer: Unsupported uniform value type.",M),E===!0&&(b.boundary=16,b.storage=Math.ceil(b.storage/16)*16),b}function m(M){let E=M.target;E.removeEventListener("dispose",m),i.deleteBuffer(s[E.id]),delete s[E.id],delete a[E.id]}function g(){for(let M in s)i.deleteBuffer(s[M]);s={},a={}}return{bind:r,update:o,dispose:g}}var Vy=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),sn=null;function Wy(){return sn===null&&(sn=new so(Vy,16,16,Nn,Hi),sn.name="DFG_LUT",sn.minFilter=Pe,sn.magFilter=Pe,sn.wrapS=Ji,sn.wrapT=Ji,sn.generateMipmaps=!1,sn.needsUpdate=!0),sn}var ul=class{constructor(t={}){let{canvas:e=ou(),context:n=null,depth:s=!0,stencil:a=!1,alpha:r=!1,antialias:o=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:h=!1,powerPreference:c="default",failIfMajorPerformanceCaveat:f=!1,reversedDepthBuffer:d=!1,outputBufferType:p=fi}=t;this.isWebGLRenderer=!0;let u;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");u=n.getContextAttributes().alpha}else u=r;let y=p,m=new Set([Ro,Ao,Eo]),g=new Set([fi,zi,Ws,os,So,To]),M=new Uint32Array(4),E=new Int32Array(4),b={textures:[],min:[],max:[],resolution:[],intensity:[]},w=null,v=null,x=[],T=[],C=null;this.domElement=e,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=Ti,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let R=this,N=!1,z=null,L=null,H=null,W=null;this._outputColorSpace=ci;let K=0,G=0,j=null,X=-1,Q=null,_t=new se,tt=new se,Gt=null,$=new zt(0),mt=0,et=e.width,yt=e.height,rt=1,Dt=null,re=null,Ct=new se(0,0,et,yt),ee=new se(0,0,et,yt),oe=!1,Yt=new es,ze=new ao,_e=!1,pi=!1,pe=new ne,ki=new U,He=new se,oi={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},mi=!1;function gi(){return j===null?rt:1}let D=n;function yi(S,P){return e.getContext(S,P)}let me,ge,ut,Re,Lt,Ht,A,_,O,it,J,lt,dt,Y,Z,ct,St,I,q,nt,at,gt,xt;try{let S={alpha:!0,depth:s,stencil:a,antialias:o,premultipliedAlpha:l,preserveDrawingBuffer:h,powerPreference:c,failIfMajorPerformanceCaveat:f};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${"188"}`),e.addEventListener("webglcontextlost",Wt,!1),e.addEventListener("webglcontextrestored",It,!1),e.addEventListener("webglcontextcreationerror",bt,!1),D===null){let P="webgl2";if(D=yi(P,S),D===null)throw yi(P)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}Nt()}catch(S){throw e.removeEventListener("webglcontextlost",Wt,!1),e.removeEventListener("webglcontextrestored",It,!1),e.removeEventListener("webglcontextcreationerror",bt,!1),Ut("WebGLRenderer: "+S.message),S}function Nt(){me=new e1(D),me.init(),at=new Oy(D,me),ge=new Wg(D,me,t,at),ut=new Ny(D,me),ge.reversedDepthBuffer&&d&&ut.buffers.depth.setReversed(!0),L=D.createFramebuffer(),H=D.createFramebuffer(),W=D.createFramebuffer(),Re=new s1(D),Lt=new _y,Ht=new Uy(D,me,ut,Lt,ge,at,Re),A=new t1(R),_=new np(D),gt=new Gg(D,_),O=new i1(D,_,Re,gt),it=new r1(D,O,_,gt,Re),I=new a1(D,ge,Ht),Z=new Xg(Lt),J=new vy(R,A,me,ge,gt,Z),lt=new Hy(R,Lt),dt=new wy,Y=new Iy(me),St=new Hg(R,A,ut,it,u,l),ct=new Ly(R,it,ge),xt=new Gy(D,Re,ge,ut),q=new Vg(D,me,Re),nt=new n1(D,me,Re),Re.programs=J.programs,R.capabilities=ge,R.extensions=me,R.properties=Lt,R.renderLists=dt,R.shadowMap=ct,R.state=ut,R.info=Re}y!==fi&&(C=new l1(y,e.width,e.height,o,s,a));let st=new mc(R,D);this.xr=st,this.getContext=function(){return D},this.getContextAttributes=function(){return D.getContextAttributes()},this.forceContextLoss=function(){let S=me.get("WEBGL_lose_context");S&&S.loseContext()},this.forceContextRestore=function(){let S=me.get("WEBGL_lose_context");S&&S.restoreContext()},this.getPixelRatio=function(){return rt},this.setPixelRatio=function(S){S===void 0||S===rt||(rt=S,this.setSize(et,yt,!1))},this.getSize=function(S){return S.set(et,yt)},this.setSize=function(S,P,V=!0){if(st.isPresenting){Ot("WebGLRenderer: Can't change size while VR device is presenting.");return}et=S,yt=P,e.width=Math.floor(S*rt),e.height=Math.floor(P*rt),V===!0&&(e.style.width=S+"px",e.style.height=P+"px"),C!==null&&C.setSize(e.width,e.height),this.setViewport(0,0,S,P)},this.getDrawingBufferSize=function(S){return S.set(et*rt,yt*rt).floor()},this.setDrawingBufferSize=function(S,P,V){et=S,yt=P,rt=V,e.width=Math.floor(S*V),e.height=Math.floor(P*V),C!==null&&C.setSize(e.width,e.height),this.setViewport(0,0,S,P)},this.setEffects=function(S){if(y===fi){Ut("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(S){for(let P=0;P<S.length;P++)if(S[P].isOutputPass===!0){Ot("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}C.setEffects(S||[])},this.getCurrentViewport=function(S){return S.copy(_t)},this.getViewport=function(S){return S.copy(Ct)},this.setViewport=function(S,P,V,F){S.isVector4?Ct.set(S.x,S.y,S.z,S.w):Ct.set(S,P,V,F),ut.viewport(_t.copy(Ct).multiplyScalar(gi()).round())},this.getScissor=function(S){return S.copy(ee)},this.setScissor=function(S,P,V,F){S.isVector4?ee.set(S.x,S.y,S.z,S.w):ee.set(S,P,V,F),ut.scissor(tt.copy(ee).multiplyScalar(gi()).round())},this.getScissorTest=function(){return oe},this.setScissorTest=function(S){ut.setScissorTest(oe=S)},this.setOpaqueSort=function(S){Dt=S},this.setTransparentSort=function(S){re=S},this.getClearColor=function(S){return S.copy(St.getClearColor())},this.setClearColor=function(){St.setClearColor(...arguments)},this.getClearAlpha=function(){return St.getClearAlpha()},this.setClearAlpha=function(){St.setClearAlpha(...arguments)},this.clear=function(S=!0,P=!0,V=!0){let F=0;if(S){let B=!1;if(j!==null){let ft=j.texture.format;B=m.has(ft)}if(B){let ft=j.texture.type,Tt=g.has(ft),pt=St.getClearColor(),Mt=St.getClearAlpha(),Pt=pt.r,Ft=pt.g,Kt=pt.b;Tt?(M[0]=Pt,M[1]=Ft,M[2]=Kt,M[3]=Mt,D.clearBufferuiv(D.COLOR,0,M)):(E[0]=Pt,E[1]=Ft,E[2]=Kt,E[3]=Mt,D.clearBufferiv(D.COLOR,0,E))}else F|=D.COLOR_BUFFER_BIT}P&&(F|=D.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),V&&(F|=D.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),F!==0&&D.clear(F)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(S){S.setRenderer(this),z=S},this.dispose=function(){e.removeEventListener("webglcontextlost",Wt,!1),e.removeEventListener("webglcontextrestored",It,!1),e.removeEventListener("webglcontextcreationerror",bt,!1),C!==null&&C.dispose(),St.dispose(),dt.dispose(),Y.dispose(),Ht.dispose(),Lt.dispose(),A.dispose(),it.dispose(),O.dispose(),gt.dispose(),xt.dispose(),J.dispose(),st.dispose(),st.removeEventListener("sessionstart",Lc),st.removeEventListener("sessionend",Nc),Gn.stop()};function Wt(S){S.preventDefault(),Yh("WebGLRenderer: Context Lost."),N=!0}function It(){Yh("WebGLRenderer: Context Restored."),N=!1;let S=Re.autoReset,P=ct.enabled,V=ct.autoUpdate,F=ct.needsUpdate,B=ct.type;Nt(),Re.autoReset=S,ct.enabled=P,ct.autoUpdate=V,ct.needsUpdate=F,ct.type=B}function bt(S){Ut("WebGLRenderer: A WebGL context could not be created. Reason: ",S.statusMessage)}function Xt(S){let P=S.target;P.removeEventListener("dispose",Xt),Te(P)}function Te(S){Di(S),Lt.remove(S)}function Di(S){let P=Lt.get(S).programs;P!==void 0&&(P.forEach(function(V){J.releaseProgram(V)}),(S.isShaderMaterial||S.isNodeMaterial)&&J.releaseShaderCache(S))}this.renderBufferDirect=function(S,P,V,F,B,ft){P===null&&(P=oi);let Tt=B.isMesh&&B.matrixWorld.determinantAffine()<0,pt=Rd(S,P,V,F,B);ut.setMaterial(F,Tt);let Mt=V.index,Pt=1;if(F.wireframe===!0){if(Mt=O.getWireframeAttribute(V),Mt===void 0)return;Pt=2}let Ft=V.drawRange,Kt=V.attributes.position,Rt=Ft.start*Pt,$t=(Ft.start+Ft.count)*Pt;ft!==null&&(Rt=Math.max(Rt,ft.start*Pt),$t=Math.min($t,(ft.start+ft.count)*Pt)),Mt!==null?(Rt=Math.max(Rt,0),$t=Math.min($t,Mt.count)):Kt!=null&&(Rt=Math.max(Rt,0),$t=Math.min($t,Kt.count));let Me=$t-Rt;if(Me<0||Me===1/0)return;gt.setup(B,F,pt,V,Mt);let ue,he=q;if(Mt!==null&&(ue=_.get(Mt),he=nt,he.setIndex(ue)),B.isMesh)F.wireframe===!0?(ut.setLineWidth(F.wireframeLinewidth*gi()),he.setMode(D.LINES)):he.setMode(D.TRIANGLES);else if(B.isLine){let Xe=F.linewidth;Xe===void 0&&(Xe=1),ut.setLineWidth(Xe*gi()),B.isLineSegments?he.setMode(D.LINES):B.isLineLoop?he.setMode(D.LINE_LOOP):he.setMode(D.LINE_STRIP)}else B.isPoints?he.setMode(D.POINTS):B.isSprite&&he.setMode(D.TRIANGLES);if(B.isBatchedMesh)if(me.get("WEBGL_multi_draw"))he.renderMultiDraw(B._multiDrawStarts,B._multiDrawCounts,B._multiDrawCount);else{let Xe=B._multiDrawStarts,Et=B._multiDrawCounts,je=B._multiDrawCount,ie=Mt?_.get(Mt).bytesPerElement:1,Vn=Lt.get(F).currentProgram.getUniforms();for(let qe=0;qe<je;qe++)Vn.setValue(D,"_gl_DrawID",qe),he.render(Xe[qe]/ie,Et[qe])}else if(B.isInstancedMesh)he.renderInstances(Rt,Me,B.count);else if(V.isInstancedBufferGeometry){let Xe=V._maxInstanceCount!==void 0?V._maxInstanceCount:1/0,Et=Math.min(V.instanceCount,Xe);he.renderInstances(Rt,Me,Et)}else he.render(Rt,Me)};function Dc(S,P,V,F){z!==null&&S.isNodeMaterial&&z.setObject(F,S),_e===!0&&Z.setState(S,V,!1),S.transparent===!0&&S.side===Si&&S.forceSinglePass===!1?(S.side=ni,S.needsUpdate=!0,aa(S,P,F),S.side=Dn,S.needsUpdate=!0,aa(S,P,F),S.side=Si):aa(S,P,F)}this.compile=function(S,P,V=null){V===null&&(V=S),z!==null&&z.renderStart(S,P,V),v=Y.get(V),v.init(P),T.push(v),V.traverseVisible(function(B){B.isLight&&B.layers.test(P.layers)&&(v.pushLight(B),B.castShadow&&v.pushShadow(B))}),S!==V&&S.traverseVisible(function(B){B.isLight&&B.layers.test(P.layers)&&(v.pushLight(B),B.castShadow&&v.pushShadow(B))}),v.setupLights(),z!==null&&z.updateLights(v.state.lightsArray),pi=this.localClippingEnabled,_e=Z.init(this.clippingPlanes,pi),_e===!0&&Z.setGlobalState(this.clippingPlanes,P),z!==null&&ct.render(v.state.shadowsArray,V,P);let F=new Set;return S.traverse(function(B){if(!(B.isMesh||B.isPoints||B.isLine||B.isSprite))return;let ft=B.material;if(ft)if(Array.isArray(ft))for(let Tt=0;Tt<ft.length;Tt++){let pt=ft[Tt];Dc(pt,V,P,B),F.add(pt)}else Dc(ft,V,P,B),F.add(ft)}),v=T.pop(),z!==null&&z.renderEnd(),F},this.compileAsync=function(S,P,V=null){let F=this.compile(S,P,V);return new Promise(B=>{function ft(){if(F.forEach(function(Tt){let Mt=Lt.get(Tt).currentProgram;(Mt===void 0||Mt.isReady())&&F.delete(Tt)}),F.size===0){B(S);return}setTimeout(ft,10)}me.get("KHR_parallel_shader_compile")!==null?ft():setTimeout(ft,10)})};let Dl=null;function Ed(S){Dl&&Dl(S)}function Lc(){Gn.stop()}function Nc(){Gn.start()}let Gn=new zu;Gn.setAnimationLoop(Ed),typeof self<"u"&&Gn.setContext(self),this.setAnimationLoop=function(S){Dl=S,st.setAnimationLoop(S),S===null?Gn.stop():Gn.start()},st.addEventListener("sessionstart",Lc),st.addEventListener("sessionend",Nc),this.render=function(S,P){if(P!==void 0&&P.isCamera!==!0){Ut("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(N===!0)return;z!==null&&z.renderStart(S,P);let V=st.enabled===!0&&st.isPresenting===!0,F=C!==null&&(j===null||V)&&C.begin(R,j);if(S.matrixWorldAutoUpdate===!0&&S.updateMatrixWorld(),P.parent===null&&P.matrixWorldAutoUpdate===!0&&P.updateMatrixWorld(),st.enabled===!0&&st.isPresenting===!0&&(C===null||C.isCompositing()===!1)&&(st.cameraAutoUpdate===!0&&st.updateCamera(P),P=st.getCamera()),S.isScene===!0&&S.onBeforeRender(R,S,P,j),v=Y.get(S,T.length),v.init(P),v.state.textureUnits=Ht.getTextureUnits(),T.push(v),pe.multiplyMatrices(P.projectionMatrix,P.matrixWorldInverse),P.isArrayCamera?ze.setFromArrayCamera(P):Yt.setFromProjectionMatrix(pe,vi,P.reversedDepth),pi=this.localClippingEnabled,_e=Z.init(this.clippingPlanes,pi),w=dt.get(S,x.length),w.init(),x.push(w),this.info.render.frame++,st.enabled===!0&&st.isPresenting===!0){let Tt=R.xr.getDepthSensingMesh();Tt!==null&&Ll(Tt,P,-1/0,R.sortObjects)}Ll(S,P,0,R.sortObjects),w.finish(),z!==null&&z.updateLights(v.state.lightsArray),R.sortObjects===!0&&w.sort(Dt,re),mi=st.enabled===!1||st.isPresenting===!1||st.hasDepthSensing()===!1,mi&&St.addToRenderList(w,S),this.info.autoReset===!0&&this.info.reset(),_e===!0&&Z.beginShadows();let B=v.state.shadowsArray;if(ct.render(B,S,P),_e===!0&&Z.endShadows(),(F&&C.hasRenderPass())===!1){let Tt=w.opaque,pt=w.transmissive;if(v.setupLights(),P.isArrayCamera){let Mt=P.cameras;if(pt.length>0)for(let Pt=0,Ft=Mt.length;Pt<Ft;Pt++){let Kt=Mt[Pt];Oc(Tt,pt,S,Kt)}mi&&St.render(S);for(let Pt=0,Ft=Mt.length;Pt<Ft;Pt++){let Kt=Mt[Pt];Uc(w,S,Kt,Kt.viewport)}}else pt.length>0&&Oc(Tt,pt,S,P),mi&&St.render(S),Uc(w,S,P)}j!==null&&G===0&&(Ht.updateMultisampleRenderTarget(j),Ht.updateRenderTargetMipmap(j)),F&&C.end(R),S.isScene===!0&&S.onAfterRender(R,S,P),gt.resetDefaultState(),X=-1,Q=null,T.pop(),T.length>0?(v=T[T.length-1],Ht.setTextureUnits(v.state.textureUnits),_e===!0&&Z.setGlobalState(R.clippingPlanes,v.state.camera)):v=null,x.pop(),x.length>0?w=x[x.length-1]:w=null,z!==null&&z.renderEnd()};function Ll(S,P,V,F){if(S.visible===!1)return;if(S.layers.test(P.layers)){if(S.isGroup)V=S.renderOrder;else if(S.isLOD)S.autoUpdate===!0&&S.update(P);else if(S.isLight)v.pushLight(S),S.castShadow&&v.pushShadow(S);else if(S.isSprite){let Tt=P.isArrayCamera?ze:Yt;if(!S.frustumCulled||S.intersectsFrustum(Tt)){F&&He.setFromMatrixPosition(S.matrixWorld).applyMatrix4(pe);let pt=it.update(S),Mt=S.material;Mt.visible&&w.push(S,pt,Mt,V,He.z,null,P)}}else if(S.isMesh||S.isLine||S.isPoints){let Tt=P.isArrayCamera?ze:Yt;if(!S.frustumCulled||S.intersectsFrustum(Tt)){let pt=it.update(S),Mt=S.material;if(F&&(S.boundingSphere!==void 0?(S.boundingSphere===null&&S.computeBoundingSphere(),He.copy(S.boundingSphere.center)):(pt.boundingSphere===null&&pt.computeBoundingSphere(),He.copy(pt.boundingSphere.center)),He.applyMatrix4(S.matrixWorld).applyMatrix4(pe)),Array.isArray(Mt)){let Pt=pt.groups;for(let Ft=0,Kt=Pt.length;Ft<Kt;Ft++){let Rt=Pt[Ft],$t=Mt[Rt.materialIndex];$t&&$t.visible&&w.push(S,pt,$t,V,He.z,Rt,P)}}else Mt.visible&&w.push(S,pt,Mt,V,He.z,null,P)}}}let ft=S.children;for(let Tt=0,pt=ft.length;Tt<pt;Tt++)Ll(ft[Tt],P,V,F)}function Uc(S,P,V,F){let{opaque:B,transmissive:ft,transparent:Tt}=S;v.setupLightsView(V),_e===!0&&Z.setGlobalState(R.clippingPlanes,V),F&&ut.viewport(_t.copy(F)),B.length>0&&sr(B,P,V),ft.length>0&&sr(ft,P,V),Tt.length>0&&sr(Tt,P,V),ut.buffers.depth.setTest(!0),ut.buffers.depth.setMask(!0),ut.buffers.color.setMask(!0),ut.setPolygonOffset(!1)}function Oc(S,P,V,F){if((V.isScene===!0?V.overrideMaterial:null)!==null)return;if(v.state.transmissionRenderTarget[F.id]===void 0){let Rt=me.has("EXT_color_buffer_half_float")||me.has("EXT_color_buffer_float");v.state.transmissionRenderTarget[F.id]=new ui(1,1,{generateMipmaps:!0,type:Rt?Hi:fi,minFilter:bn,samples:Math.max(4,ge.samples),stencilBuffer:a,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:jt.workingColorSpace})}let ft=v.state.transmissionRenderTarget[F.id],Tt=F.viewport||_t;ft.setSize(Tt.z*R.transmissionResolutionScale,Tt.w*R.transmissionResolutionScale);let pt=R.getRenderTarget(),Mt=R.getActiveCubeFace(),Pt=R.getActiveMipmapLevel();R.setRenderTarget(ft),R.getClearColor($),mt=R.getClearAlpha(),mt<1&&R.setClearColor(16777215,.5),R.clear(),mi&&St.render(V);let Ft=R.toneMapping;R.toneMapping=Ti;let Kt=F.viewport;if(F.viewport!==void 0&&(F.viewport=void 0),v.setupLightsView(F),_e===!0&&Z.setGlobalState(R.clippingPlanes,F),sr(S,V,F),Ht.updateMultisampleRenderTarget(ft),Ht.updateRenderTargetMipmap(ft),me.has("WEBGL_multisampled_render_to_texture")===!1){let Rt=!1;for(let $t=0,Me=P.length;$t<Me;$t++){let ue=P[$t],{object:he,geometry:Xe,material:Et,group:je}=ue;if(Et.side===Si&&he.layers.test(F.layers)){let ie=Et.side;Et.side=ni,Et.needsUpdate=!0,Fc(he,V,F,Xe,Et,je),Et.side=ie,Et.needsUpdate=!0,Rt=!0}}Rt===!0&&(Ht.updateMultisampleRenderTarget(ft),Ht.updateRenderTargetMipmap(ft))}R.setRenderTarget(pt,Mt,Pt),R.setClearColor($,mt),Kt!==void 0&&(F.viewport=Kt),R.toneMapping=Ft}function sr(S,P,V){let F=P.isScene===!0?P.overrideMaterial:null;for(let B=0,ft=S.length;B<ft;B++){let Tt=S[B],{object:pt,geometry:Mt,group:Pt}=Tt,Ft=Tt.material;Ft.allowOverride===!0&&F!==null&&(Ft=F),pt.layers.test(V.layers)&&Fc(pt,P,V,Mt,Ft,Pt)}}function Fc(S,P,V,F,B,ft){z!==null&&B.isNodeMaterial&&z.setObject(S,B),S.onBeforeRender(R,P,V,F,B,ft),S.modelViewMatrix.multiplyMatrices(V.matrixWorldInverse,S.matrixWorld),S.normalMatrix.getNormalMatrix(S.modelViewMatrix),B.onBeforeRender(R,P,V,F,S,ft),B.transparent===!0&&B.side===Si&&B.forceSinglePass===!1?(B.side=ni,B.needsUpdate=!0,R.renderBufferDirect(V,P,F,B,S,ft),B.side=Dn,B.needsUpdate=!0,R.renderBufferDirect(V,P,F,B,S,ft),B.side=Si):R.renderBufferDirect(V,P,F,B,S,ft),S.onAfterRender(R,P,V,F,B,ft)}function Bc(S){let P=0;for(let V of S)V.texture!==null&&P++;return P}function aa(S,P,V){P.isScene!==!0&&(P=oi);let F=Lt.get(S),B=v.state.lights,ft=v.state.shadowsArray,Tt=B.state.version,pt=J.getParameters(S,B.state,ft,P,V,v.state.lightProbeGridArray),Mt=J.getProgramCacheKey(pt),Pt=F.programs;F.environment=S.isMeshStandardMaterial||S.isMeshLambertMaterial||S.isMeshPhongMaterial?P.environment:null,F.fog=P.fog;let Ft=S.isMeshStandardMaterial||S.isMeshLambertMaterial&&!S.envMap||S.isMeshPhongMaterial&&!S.envMap;F.envMap=A.get(S.envMap||F.environment,Ft),F.envMapRotation=F.environment!==null&&S.envMap===null?P.environmentRotation:S.envMapRotation,Pt===void 0&&(S.addEventListener("dispose",Xt),Pt=new Map,F.programs=Pt,F.programVariants=new Map);let Kt=Pt.get(Mt);if(Kt!==void 0){if(F.currentProgram===Kt&&F.lightsStateVersion===Tt)return Hc(S,pt),Kt}else pt.uniforms=J.getUniforms(S),z!==null&&S.isNodeMaterial&&z.build(S,V,pt),S.onBeforeCompile(pt,R),Kt=J.acquireProgram(pt,Mt),Pt.set(Mt,Kt),F.uniforms=pt.uniforms;let Rt=F.uniforms;return(!S.isShaderMaterial&&!S.isRawShaderMaterial||S.clipping===!0)&&(Rt.clippingPlanes=Z.uniform),Hc(S,pt),F.needsLights=Cd(S),F.lightsStateVersion=Tt,F.needsLights&&(Rt.ambientLightColor.value=B.state.ambient,Rt.sunLights.value=B.state.sun,Rt.sunLightShadows.value=B.state.sunShadow,Rt.directionalLights.value=B.state.directional,Rt.directionalLightShadows.value=B.state.directionalShadow,Rt.spotLights.value=B.state.spot,Rt.spotLightShadows.value=B.state.spotShadow,Rt.rectAreaLights.value=B.state.rectArea,Rt.ltc_1.value=B.state.rectAreaLTC1,Rt.ltc_2.value=B.state.rectAreaLTC2,Rt.pointLights.value=B.state.point,Rt.pointLightShadows.value=B.state.pointShadow,Rt.hemisphereLights.value=B.state.hemi,Rt.sunShadowMatrix.value=B.state.sunShadowMatrix,Rt.sunShadowCascade.value=B.state.sunShadowCascade,Rt.directionalShadowMatrix.value=B.state.directionalShadowMatrix,Rt.spotLightMatrix.value=B.state.spotLightMatrix,Rt.spotLightMap.value=B.state.spotLightMap,Rt.pointShadowMatrix.value=B.state.pointShadowMatrix),F.numLightProbeGrids=Bc(v.state.lightProbeGridArray),F.currentProgram=Kt,F.uniformsList=null,Kt}function Ad(S,P,V,F,B){let ft=Lt.get(S),Tt=ft.currentProgram.id+","+F+","+B,pt=ft.programVariants.get(Tt);return pt===void 0?(pt=aa(S,P,V),ft.programVariants.set(Tt,pt)):(ft.currentProgram=pt,ft.uniformsList=null,ft.outputColorSpace=F,ft.toneMapping=B),pt}function zc(S){if(S.uniformsList===null){let P=S.currentProgram.getUniforms();S.uniformsList=Xs.seqWithValue(P.seq,S.uniforms)}return S.uniformsList}function Hc(S,P){let V=Lt.get(S);V.outputColorSpace=P.outputColorSpace,V.batching=P.batching,V.batchingColor=P.batchingColor,V.instancing=P.instancing,V.instancingColor=P.instancingColor,V.instancingMorph=P.instancingMorph,V.skinning=P.skinning,V.morphTargets=P.morphTargets,V.morphNormals=P.morphNormals,V.morphColors=P.morphColors,V.morphTargetsCount=P.morphTargetsCount,V.numClippingPlanes=P.numClippingPlanes,V.numIntersection=P.numClipIntersection,V.vertexAlphas=P.vertexAlphas,V.vertexTangents=P.vertexTangents,V.toneMapping=P.toneMapping}function Rd(S,P,V,F,B){P.isScene!==!0&&(P=oi),Ht.resetTextureUnits();let ft=P.fog,Tt=F.isMeshStandardMaterial||F.isMeshLambertMaterial||F.isMeshPhongMaterial?P.environment:null,pt=j===null?R.outputColorSpace:j.isXRRenderTarget===!0?j.texture.colorSpace:jt.workingColorSpace,Mt=F.isMeshStandardMaterial||F.isMeshLambertMaterial&&!F.envMap||F.isMeshPhongMaterial&&!F.envMap,Pt=A.get(F.envMap||Tt,Mt),Ft=F.vertexColors===!0&&!!V.attributes.color&&V.attributes.color.itemSize===4,Kt=!!V.attributes.tangent&&(!!F.normalMap||F.anisotropy>0),Rt=!!V.morphAttributes.position,$t=!!V.morphAttributes.normal,Me=!!V.morphAttributes.color,ue=Ti;F.toneMapped&&(j===null||j.isXRRenderTarget===!0)&&(ue=R.toneMapping);let he=V.morphAttributes.position||V.morphAttributes.normal||V.morphAttributes.color,Xe=he!==void 0?he.length:0,Et=Lt.get(F),je=v.state.lights;if(_e===!0&&(pi===!0||S!==Q)){let de=S===Q&&F.id===X;Z.setState(F,S,de)}let ie=!1,Vn=!1;F.version===Et.__version?Et.needsLights&&Et.lightsStateVersion!==je.state.version||B.isBatchedMesh&&Et.batching===!1||!B.isBatchedMesh&&Et.batching===!0||B.isBatchedMesh&&Et.batchingColor===!0&&B._colorsTexture===null||B.isBatchedMesh&&Et.batchingColor===!1&&B._colorsTexture!==null||B.isInstancedMesh&&Et.instancing===!1||!B.isInstancedMesh&&Et.instancing===!0||B.isSkinnedMesh&&Et.skinning===!1||!B.isSkinnedMesh&&Et.skinning===!0||B.isInstancedMesh&&Et.instancingColor===!0&&B.instanceColor===null||B.isInstancedMesh&&Et.instancingColor===!1&&B.instanceColor!==null||B.isInstancedMesh&&Et.instancingMorph===!0&&B.morphTexture===null||B.isInstancedMesh&&Et.instancingMorph===!1&&B.morphTexture!==null||Et.envMap!==Pt||F.fog===!0&&Et.fog!==ft||Et.numClippingPlanes!==void 0&&(Et.numClippingPlanes!==Z.numPlanes||Et.numIntersection!==Z.numIntersection)||Et.vertexAlphas!==Ft||Et.vertexTangents!==Kt||Et.morphTargets!==Rt||Et.morphNormals!==$t||Et.morphColors!==Me||Et.morphTargetsCount!==Xe||Et.numLightProbeGrids!==Bc(v.state.lightProbeGridArray)?ie=!0:(Et.outputColorSpace!==pt||Et.toneMapping!==ue)&&(Vn=!0):(ie=!0,Et.__version=F.version);let qe=Et.currentProgram;(ie===!0||Vn===!0)&&(qe=Vn===!0?Ad(F,P,B,pt,ue):aa(F,P,B),z&&F.isNodeMaterial&&z.onUpdateProgram(F,qe,Et));let ar=!1,Mn=!1,Wn=!1,Qt=qe.getUniforms(),Ue=Et.uniforms;if(ut.useProgram(qe.program)&&(ar=!0,Mn=!0,Wn=!0),F.id!==X&&(X=F.id,Mn=!0),ar||Q!==S){ut.buffers.depth.getReversed()&&S.reversedDepth!==!0&&(S._reversedDepth=!0,S.updateProjectionMatrix()),Qt.setValue(D,"projectionMatrix",S.projectionMatrix),Qt.setValue(D,"viewMatrix",S.matrixWorldInverse);let Ie=Qt.map.cameraPosition;Ie!==void 0&&Ie.setValue(D,ki.setFromMatrixPosition(S.matrixWorld)),ge.logarithmicDepthBuffer&&Qt.setValue(D,"logDepthBufFC",2/(Math.log(S.far+1)/Math.LN2)),(F.isMeshPhongMaterial||F.isMeshToonMaterial||F.isMeshLambertMaterial||F.isMeshBasicMaterial||F.isMeshStandardMaterial||F.isShaderMaterial)&&Qt.setValue(D,"isOrthographic",S.isOrthographicCamera===!0),Q!==S&&(Q=S,Mn=!0,Wn=!0)}if(Et.needsLights&&(je.state.sunShadowMap.length>0&&Qt.setValue(D,"sunShadowMap",je.state.sunShadowMap,Ht),je.state.directionalShadowMap.length>0&&Qt.setValue(D,"directionalShadowMap",je.state.directionalShadowMap,Ht),je.state.spotShadowMap.length>0&&Qt.setValue(D,"spotShadowMap",je.state.spotShadowMap,Ht),je.state.pointShadowMap.length>0&&Qt.setValue(D,"pointShadowMap",je.state.pointShadowMap,Ht)),B.isSkinnedMesh){Qt.setOptional(D,B,"bindMatrix"),Qt.setOptional(D,B,"bindMatrixInverse");let de=B.skeleton;de&&(de.boneTexture===null&&de.computeBoneTexture(),Qt.setValue(D,"boneTexture",de.boneTexture,Ht))}B.isBatchedMesh&&(Qt.setOptional(D,B,"batchingTexture"),Qt.setValue(D,"batchingTexture",B._matricesTexture,Ht),Qt.setOptional(D,B,"batchingIdTexture"),Qt.setValue(D,"batchingIdTexture",B._indirectTexture,Ht),Qt.setOptional(D,B,"batchingColorTexture"),B._colorsTexture!==null&&Qt.setValue(D,"batchingColorTexture",B._colorsTexture,Ht));let Li=V.morphAttributes;if((Li.position!==void 0||Li.normal!==void 0||Li.color!==void 0)&&I.update(B,V,qe),(Mn||Et.receiveShadow!==B.receiveShadow)&&(Et.receiveShadow=B.receiveShadow,Qt.setValue(D,"receiveShadow",B.receiveShadow)),(F.isMeshStandardMaterial||F.isMeshLambertMaterial||F.isMeshPhongMaterial)&&F.envMap===null&&P.environment!==null&&(Ue.envMapIntensity.value=P.environmentIntensity),Ue.dfgLUT!==void 0&&(Ue.dfgLUT.value=Wy()),Mn){if(Qt.setValue(D,"toneMappingExposure",R.toneMappingExposure),Et.needsLights&&Id(Ue,Wn),ft&&F.fog===!0&&lt.refreshFogUniforms(Ue,ft),lt.refreshMaterialUniforms(Ue,F,rt,yt,v.state.transmissionRenderTarget[S.id]),Et.needsLights&&Et.numLightProbeGrids>0){let de=b,Ie=0;for(let Yi of v.state.lightProbeGridArray)Yi.texture!==null&&(de.textures[Ie]=Yi.texture,de.min[Ie]=Yi.boundingBox.min,de.max[Ie]=Yi.boundingBox.max,de.resolution[Ie]=Yi.resolution,de.intensity[Ie]=Yi.intensity,Ie++);for(let Yi in de)de[Yi].length=Ie;Ue.probesSH.value=de.textures,Ue.probesMin.value=de.min,Ue.probesMax.value=de.max,Ue.probesResolution.value=de.resolution,Ue.probesIntensity.value=de.intensity}Xs.upload(D,zc(Et),Ue,Ht)}if(F.isShaderMaterial&&F.uniformsNeedUpdate===!0&&(Xs.upload(D,zc(Et),Ue,Ht),F.uniformsNeedUpdate=!1),F.isSpriteMaterial&&Qt.setValue(D,"center",B.center),Qt.setValue(D,"modelViewMatrix",B.modelViewMatrix),Qt.setValue(D,"normalMatrix",B.normalMatrix),Qt.setValue(D,"modelMatrix",B.matrixWorld),F.uniformsGroups!==void 0){let de=F.uniformsGroups;for(let Ie=0,Yi=de.length;Ie<Yi;Ie++){let Vc=de[Ie];xt.update(Vc,qe),xt.bind(Vc,qe)}}return qe}function Id(S,P){S.ambientLightColor.needsUpdate=P,S.sunLights.needsUpdate=P,S.sunLightShadows.needsUpdate=P,S.directionalLights.needsUpdate=P,S.directionalLightShadows.needsUpdate=P,S.pointLights.needsUpdate=P,S.pointLightShadows.needsUpdate=P,S.spotLights.needsUpdate=P,S.spotLightShadows.needsUpdate=P,S.rectAreaLights.needsUpdate=P,S.hemisphereLights.needsUpdate=P}function Cd(S){return S.isMeshLambertMaterial||S.isMeshToonMaterial||S.isMeshPhongMaterial||S.isMeshStandardMaterial||S.isShadowMaterial||S.isShaderMaterial&&S.lights===!0}this.getActiveCubeFace=function(){return K},this.getActiveMipmapLevel=function(){return G},this.getRenderTarget=function(){return j},this.setRenderTargetTextures=function(S,P,V){let F=Lt.get(S);F.__autoAllocateDepthBuffer=S.resolveDepthBuffer===!1,F.__autoAllocateDepthBuffer===!1&&(F.__useRenderToTexture=!1),Lt.get(S.texture).__webglTexture=P,Lt.get(S.depthTexture).__webglTexture=F.__autoAllocateDepthBuffer?void 0:V,F.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(S,P){let V=Lt.get(S);V.__webglFramebuffer=P,V.__useDefaultFramebuffer=P===void 0},this.setRenderTarget=function(S,P=0,V=0){j=S,K=P,G=V;let F=null,B=!1,ft=!1;if(S){let pt=Lt.get(S);if(pt.__useDefaultFramebuffer!==void 0){ut.bindFramebuffer(D.FRAMEBUFFER,pt.__webglFramebuffer),_t.copy(S.viewport),tt.copy(S.scissor),Gt=S.scissorTest,ut.viewport(_t),ut.scissor(tt),ut.setScissorTest(Gt),X=-1;return}else if(pt.__webglFramebuffer===void 0)Ht.setupRenderTarget(S);else if(pt.__hasExternalTextures)Ht.rebindTextures(S,Lt.get(S.texture).__webglTexture,Lt.get(S.depthTexture).__webglTexture);else if(S.depthBuffer){let Ft=S.depthTexture;if(pt.__boundDepthTexture!==Ft){if(Ft!==null&&Lt.has(Ft)&&(S.width!==Ft.image.width||S.height!==Ft.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");Ht.setupDepthRenderbuffer(S)}}let Mt=S.texture;(Mt.isData3DTexture||Mt.isDataArrayTexture||Mt.isCompressedArrayTexture)&&(ft=!0);let Pt=Lt.get(S).__webglFramebuffer;S.isWebGLCubeRenderTarget?(Array.isArray(Pt[P])?F=Pt[P][V]:F=Pt[P],B=!0):S.samples>0&&Ht.useMultisampledRTT(S)===!1?F=Lt.get(S).__webglMultisampledFramebuffer:Array.isArray(Pt)?F=Pt[V]:F=Pt,_t.copy(S.viewport),tt.copy(S.scissor),Gt=S.scissorTest}else _t.copy(Ct).multiplyScalar(rt).round(),tt.copy(ee).multiplyScalar(rt).round(),Gt=oe;if(V!==0&&(F=L),ut.bindFramebuffer(D.FRAMEBUFFER,F)&&ut.drawBuffers(S,F),ut.viewport(_t),ut.scissor(tt),ut.setScissorTest(Gt),B){let pt=Lt.get(S.texture);D.framebufferTexture2D(D.FRAMEBUFFER,D.COLOR_ATTACHMENT0,D.TEXTURE_CUBE_MAP_POSITIVE_X+P,pt.__webglTexture,V)}else if(ft){let pt=P;for(let Mt=0;Mt<S.textures.length;Mt++){let Pt=Lt.get(S.textures[Mt]);D.framebufferTextureLayer(D.FRAMEBUFFER,D.COLOR_ATTACHMENT0+Mt,Pt.__webglTexture,V,pt)}}else if(S!==null&&V!==0){let pt=Lt.get(S.texture);D.framebufferTexture2D(D.FRAMEBUFFER,D.COLOR_ATTACHMENT0,D.TEXTURE_2D,pt.__webglTexture,V)}X=-1};function Gc(S){let P=Lt.get(S);return(P.__readFormat!==S.format||P.__readType!==S.type)&&(P.__readFormat=S.format,P.__readType=S.type,P.__formatReadable=ge.textureFormatReadable(S.format),P.__typeReadable=ge.textureTypeReadable(S.type)),P}this.readRenderTargetPixels=function(S,P,V,F,B,ft,Tt,pt=0){if(!(S&&S.isWebGLRenderTarget)){Ut("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Mt=Lt.get(S).__webglFramebuffer;if(S.isWebGLCubeRenderTarget&&Tt!==void 0&&(Mt=Mt[Tt]),Array.isArray(Mt)&&(Mt=Mt[0]),Mt){let Pt=ut.getBoundFramebuffer(D.READ_FRAMEBUFFER);ut.bindFramebuffer(D.READ_FRAMEBUFFER,Mt);try{let Ft=S.textures[pt],Kt=Ft.format,Rt=Ft.type;S.textures.length>1&&D.readBuffer(D.COLOR_ATTACHMENT0+pt);let $t=Gc(Ft);if($t.__formatReadable===!1){Ut("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if($t.__typeReadable===!1){Ut("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}P>=0&&P<=S.width-F&&V>=0&&V<=S.height-B&&D.readPixels(P,V,F,B,at.convert(Kt),at.convert(Rt),ft)}finally{ut.bindFramebuffer(D.READ_FRAMEBUFFER,Pt)}}},this.readRenderTargetPixelsAsync=async function(S,P,V,F,B,ft,Tt,pt=0){if(!(S&&S.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Mt=Lt.get(S).__webglFramebuffer;if(S.isWebGLCubeRenderTarget&&Tt!==void 0&&(Mt=Mt[Tt]),Array.isArray(Mt)&&(Mt=Mt[0]),Mt)if(P>=0&&P<=S.width-F&&V>=0&&V<=S.height-B){let Pt=ut.getBoundFramebuffer(D.READ_FRAMEBUFFER);ut.bindFramebuffer(D.READ_FRAMEBUFFER,Mt);let Ft=S.textures[pt],Kt=Ft.format,Rt=Ft.type;S.textures.length>1&&D.readBuffer(D.COLOR_ATTACHMENT0+pt);let $t=Gc(Ft);if($t.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if($t.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let Me=D.createBuffer();D.bindBuffer(D.PIXEL_PACK_BUFFER,Me),D.bufferData(D.PIXEL_PACK_BUFFER,ft.byteLength,D.STREAM_READ),D.readPixels(P,V,F,B,at.convert(Kt),at.convert(Rt),0),D.bindBuffer(D.PIXEL_PACK_BUFFER,null),ut.bindFramebuffer(D.READ_FRAMEBUFFER,Pt);let ue=D.fenceSync(D.SYNC_GPU_COMMANDS_COMPLETE,0);return D.flush(),await hu(D,ue,4),D.bindBuffer(D.PIXEL_PACK_BUFFER,Me),D.getBufferSubData(D.PIXEL_PACK_BUFFER,0,ft),D.bindBuffer(D.PIXEL_PACK_BUFFER,null),D.deleteBuffer(Me),D.deleteSync(ue),ft}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(S,P=null,V=0){let F=Math.pow(2,-V),B=Math.floor(S.image.width*F),ft=Math.floor(S.image.height*F),Tt=P!==null?P.x:0,pt=P!==null?P.y:0;Ht.setTexture2D(S,0),ut.activeTexture(D.TEXTURE0),D.copyTexSubImage2D(D.TEXTURE_2D,V,0,0,Tt,pt,B,ft),ut.unbindTexture()},this.copyTextureToTexture=function(S,P,V=null,F=null,B=0,ft=0){let Tt,pt,Mt,Pt,Ft,Kt,Rt,$t,Me,ue=S.isCompressedTexture?S.mipmaps[ft]:S.image;if(V!==null)Tt=V.max.x-V.min.x,pt=V.max.y-V.min.y,Mt=V.isBox3?V.max.z-V.min.z:1,Pt=V.min.x,Ft=V.min.y,Kt=V.isBox3?V.min.z:0;else{let Qt=Math.pow(2,-B);Tt=Math.floor(S.width*Qt),pt=Math.floor(S.height*Qt),S.isDataArrayTexture?Mt=ue.depth:S.isData3DTexture?Mt=Math.floor(ue.depth*Qt):Mt=1,Pt=0,Ft=0,Kt=0}F!==null?(Rt=F.x,$t=F.y,Me=F.z):(Rt=0,$t=0,Me=0);let he=at.convert(P.format),Xe=at.convert(P.type),Et;P.isData3DTexture?(Ht.setTexture3D(P,0),Et=D.TEXTURE_3D):P.isDataArrayTexture||P.isCompressedArrayTexture?(Ht.setTexture2DArray(P,0),Et=D.TEXTURE_2D_ARRAY):(Ht.setTexture2D(P,0),Et=D.TEXTURE_2D),ut.activeTexture(D.TEXTURE0),ut.pixelStorei(D.UNPACK_FLIP_Y_WEBGL,P.flipY),ut.pixelStorei(D.UNPACK_PREMULTIPLY_ALPHA_WEBGL,P.premultiplyAlpha),ut.pixelStorei(D.UNPACK_ALIGNMENT,P.unpackAlignment);let je=ut.getParameter(D.UNPACK_ROW_LENGTH),ie=ut.getParameter(D.UNPACK_IMAGE_HEIGHT),Vn=ut.getParameter(D.UNPACK_SKIP_PIXELS),qe=ut.getParameter(D.UNPACK_SKIP_ROWS),ar=ut.getParameter(D.UNPACK_SKIP_IMAGES);ut.pixelStorei(D.UNPACK_ROW_LENGTH,ue.width),ut.pixelStorei(D.UNPACK_IMAGE_HEIGHT,ue.height),ut.pixelStorei(D.UNPACK_SKIP_PIXELS,Pt),ut.pixelStorei(D.UNPACK_SKIP_ROWS,Ft),ut.pixelStorei(D.UNPACK_SKIP_IMAGES,Kt);let Mn=S.isDataArrayTexture||S.isData3DTexture,Wn=P.isDataArrayTexture||P.isData3DTexture;if(S.isDepthTexture){let Qt=Lt.get(S),Ue=Lt.get(P),Li=Lt.get(Qt.__renderTarget),de=Lt.get(Ue.__renderTarget);ut.bindFramebuffer(D.READ_FRAMEBUFFER,Li.__webglFramebuffer),ut.bindFramebuffer(D.DRAW_FRAMEBUFFER,de.__webglFramebuffer);for(let Ie=0;Ie<Mt;Ie++)Mn&&(D.framebufferTextureLayer(D.READ_FRAMEBUFFER,D.COLOR_ATTACHMENT0,Lt.get(S).__webglTexture,B,Kt+Ie),D.framebufferTextureLayer(D.DRAW_FRAMEBUFFER,D.COLOR_ATTACHMENT0,Lt.get(P).__webglTexture,ft,Me+Ie)),D.blitFramebuffer(Pt,Ft,Pt+Tt,Ft+pt,Rt,$t,Rt+Tt,$t+pt,D.DEPTH_BUFFER_BIT,D.NEAREST);ut.bindFramebuffer(D.READ_FRAMEBUFFER,null),ut.bindFramebuffer(D.DRAW_FRAMEBUFFER,null)}else if(B!==0||S.isRenderTargetTexture||Lt.has(S)){let Qt=Lt.get(S),Ue=Lt.get(P);ut.bindFramebuffer(D.READ_FRAMEBUFFER,H),ut.bindFramebuffer(D.DRAW_FRAMEBUFFER,W);for(let Li=0;Li<Mt;Li++)Mn?D.framebufferTextureLayer(D.READ_FRAMEBUFFER,D.COLOR_ATTACHMENT0,Qt.__webglTexture,B,Kt+Li):D.framebufferTexture2D(D.READ_FRAMEBUFFER,D.COLOR_ATTACHMENT0,D.TEXTURE_2D,Qt.__webglTexture,B),Wn?D.framebufferTextureLayer(D.DRAW_FRAMEBUFFER,D.COLOR_ATTACHMENT0,Ue.__webglTexture,ft,Me+Li):D.framebufferTexture2D(D.DRAW_FRAMEBUFFER,D.COLOR_ATTACHMENT0,D.TEXTURE_2D,Ue.__webglTexture,ft),B!==0?D.blitFramebuffer(Pt,Ft,Pt+Tt,Ft+pt,Rt,$t,Rt+Tt,$t+pt,D.COLOR_BUFFER_BIT,D.NEAREST):Wn?D.copyTexSubImage3D(Et,ft,Rt,$t,Me+Li,Pt,Ft,Tt,pt):D.copyTexSubImage2D(Et,ft,Rt,$t,Pt,Ft,Tt,pt);ut.bindFramebuffer(D.READ_FRAMEBUFFER,null),ut.bindFramebuffer(D.DRAW_FRAMEBUFFER,null)}else Wn?S.isDataTexture||S.isData3DTexture?D.texSubImage3D(Et,ft,Rt,$t,Me,Tt,pt,Mt,he,Xe,ue.data):P.isCompressedArrayTexture?D.compressedTexSubImage3D(Et,ft,Rt,$t,Me,ue.width,ue.height,Mt,he,ue.data):D.texSubImage3D(Et,ft,Rt,$t,Me,Tt,pt,Mt,he,Xe,ue):S.isDataTexture?D.texSubImage2D(D.TEXTURE_2D,ft,Rt,$t,Tt,pt,he,Xe,ue.data):S.isCompressedTexture?D.compressedTexSubImage2D(D.TEXTURE_2D,ft,Rt,$t,ue.width,ue.height,he,ue.data):D.texSubImage2D(D.TEXTURE_2D,ft,Rt,$t,Tt,pt,he,Xe,ue);ut.pixelStorei(D.UNPACK_ROW_LENGTH,je),ut.pixelStorei(D.UNPACK_IMAGE_HEIGHT,ie),ut.pixelStorei(D.UNPACK_SKIP_PIXELS,Vn),ut.pixelStorei(D.UNPACK_SKIP_ROWS,qe),ut.pixelStorei(D.UNPACK_SKIP_IMAGES,ar),ft===0&&P.generateMipmaps===!0&&P.mipmapsAutoUpdate===!0&&D.generateMipmap(Et),ut.unbindTexture()},this.initRenderTarget=function(S){Lt.get(S).__webglFramebuffer===void 0&&Ht.setupRenderTarget(S)},this.initTexture=function(S){S.isCubeTexture?Ht.setTextureCube(S,0):S.isData3DTexture?Ht.setTexture3D(S,0):S.isDataArrayTexture||S.isCompressedArrayTexture?Ht.setTexture2DArray(S,0):Ht.setTexture2D(S,0),ut.unbindTexture()},this.resetState=function(){K=0,G=0,j=null,ut.reset(),gt.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return vi}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;let e=this.getContext();e.drawingBufferColorSpace=jt._getDrawingBufferColorSpace(t),e.unpackColorSpace=jt._getUnpackColorSpace()}};var Ja=(i,t)=>i+t+(ce[t]?"?v="+ce[t]:"");var le=3.2;var Ku=8,Un=30;var Ae=4,Xy=`
precision highp float;
in vec4 aPos; in vec4 aNor;
uniform mat4 modelViewMatrix, projectionMatrix;
uniform float uY;
uniform vec4 uReg[10];
uniform float uEz[10];
out vec3 vQ; flat out vec4 vR; out vec3 vN; out vec3 vW;
void main() {
  vec3 p = aPos.xyz * ${(1/2048).toFixed(12)};
  // the underside of this floor is in the same place as the ceiling of the one below, and they'd fight
  if (aNor.y < -100. && p.y < -.28) p.y += .025;
  int r = int(aNor.w + .5);
  float w = ${Un.toFixed(1)} - p.z;
  vQ = vec3(${Ae.toFixed(1)} * w + (p.x - ${Ae.toFixed(1)}) * ${Un.toFixed(1)}, uEz[r] * w + (p.y - uEz[r]) * ${Un.toFixed(1)}, w);
  vR = uReg[r];
  vN = aNor.xyz;
  vW = p + vec3(0., uY, 0.);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`,qy=`
precision highp float;
uniform sampler2D uMap;
uniform vec3 uTint, uLiftPos, uLiftCol, uAdd;
uniform float uDim;
in vec3 vQ; flat in vec4 vR; in vec3 vN; in vec3 vW;
out vec4 o;
void main() {
  vec2 f = vQ.xy / vQ.z;
  vec3 c = texture(uMap, vec2(vR.x + f.x * vR.y, vR.z + f.y * vR.w)).rgb;
  c *= c;                                   // near enough to linear
  vec3 L = uLiftPos - vW;
  float d2 = dot(L, L);
  float nl = max(dot(normalize(vN), L * inversesqrt(d2)) * .72 + .28, 0.);
  vec3 lit = c * uTint * uDim;
  lit += (c * 1.5 + .012) * uLiftCol * (nl / (1. + d2 * .55));
  lit += uAdd * (c + .02);
  o = vec4(sqrt(lit), 1.);
}`;async function Yy(i){let t=new Response(i).body.pipeThrough(new DecompressionStream("gzip"));return await new Response(t).arrayBuffer()}function $y(i){let e=new DataView(i).getUint32(0,!0),n=JSON.parse(new TextDecoder().decode(new Uint8Array(i,4,e))),s=4+e,a=new Int16Array(i,s,n.v*4);s+=n.v*8;let r=new Int8Array(i,s,n.v*4);s+=n.v*4;let o=n.v>65535?new Uint32Array(i,s,n.i):new Uint16Array(i,s,n.i),l=new ii;return l.setAttribute("aPos",new Se(a,4,!1)),l.setAttribute("aNor",new Se(r,4,!1)),l.setIndex(new Se(o,1)),{geometry:l,head:n}}var ju={imageOrientation:"flipY",premultiplyAlpha:"none",colorSpaceConversion:"none"},Zy=(async()=>{try{let i=document.createElement("canvas");i.width=1,i.height=2;let t=i.getContext("2d",{willReadFrequently:!0});t.fillStyle="#f00",t.fillRect(0,0,1,1),t.fillStyle="#00f",t.fillRect(0,1,1,1);let e=await createImageBitmap(await new Promise(n=>i.toBlob(n)),ju);return t.drawImage(e,0,0),t.getImageData(0,0,1,1).data[2]>200}catch{return!1}})();async function Jy(i){let t=await fetch(i);if(!t.ok)throw new Error(i+" "+t.status);let e=await t.blob(),n=await Zy,s;n?s=await createImageBitmap(e,ju):(s=new Image,s.src=URL.createObjectURL(e),await s.decode());let a=new Ge(s);return a.flipY=!n,a.generateMipmaps=!1,a.minFilter=a.magFilter=Pe,a.colorSpace=si,a.needsUpdate=!0,a}var On={uLiftPos:{value:new U(1.45,1.9,-.7)},uLiftCol:{value:new zt(1,.72,.42)}};async function $s(i,t){let[e,n]=await Promise.all([fetch(Ja(i,`rooms/${t}.bin`)).then(c=>{if(!c.ok)throw new Error(t+" "+c.status);return c.arrayBuffer()}).then(Yy),Jy(Ja(i,`rooms/${t}.webp`))]),{geometry:s,head:a}=$y(e),r=[],o=[];for(let c=0;c<10;c++){let f=a.regions[c]||[0,0,0,0,0];o.push(f[0]),r.push(new se(f[1],f[2],f[3],f[4]))}let l=new wi({glslVersion:Vi,vertexShader:Xy,fragmentShader:qy,uniforms:{uMap:{value:n},uReg:{value:r},uEz:{value:o},uY:{value:0},uTint:{value:new zt(1,1,1)},uAdd:{value:new zt(0,0,0)},uDim:{value:1},uLiftPos:On.uLiftPos,uLiftCol:On.uLiftCol}}),h=new ye(s,l);return h.frustumCulled=!1,h.name=t,h.setY=c=>{h.position.y=c,l.uniforms.uY.value=c},h}var pl=class{constructor(t){this.canvas=t,this.r=new ul({canvas:t,antialias:!0,alpha:!1,powerPreference:"high-performance",stencil:!1}),this.r.outputColorSpace=Qn,this.r.toneMapping=Ti,this.r.setClearColor(329226,1),this.scene=new xa,this.cam=new Qe(30,1,8,90),this.quality=1,this.tilt={x:0,y:0},this.eyeY=0,this.eyeX=Ae,this.zoom=1,this.size()}size(){let t=innerWidth,e=innerHeight;this.w=t,this.h=e,this.dpr=Math.min(devicePixelRatio||1,3)*this.quality,this.r.setPixelRatio(this.dpr),this.r.setSize(t,e,!1);let n=t/e;this.vw=Math.max(Ku+.12,17.2*n),this.vh=this.vw/n,this.px=t/this.vw,this.floorPx=this.px*le}look(t,e=Ae,n=1){this.eyeY=t,this.eyeX=e,this.zoom=n;let s=this.tilt.x,a=this.tilt.y,r=this.cam.near,o=r/Un;this.cam.position.set(Ae+s,t+a,Un);let l=this.vw/2/n,h=this.vh/2/n,c=e-Ae-s,f=-a;this.cam.projectionMatrix.makePerspective((c-l)*o,(c+l)*o,(f+h)*o,(f-h)*o,r,this.cam.far,this.r.coordinateSystem),this.cam.projectionMatrixInverse.copy(this.cam.projectionMatrix).invert(),this.cam.updateMatrixWorld()}project(t,e,n,s={x:0,y:0}){let a=Un/(Un-n),r=Ae+this.tilt.x,o=this.eyeY+this.tilt.y;return s.x=this.w/2+(r+(t-r)*a-this.eyeX)*this.px*this.zoom,s.y=this.h/2-(o+(e-o)*a-this.eyeY)*this.px*this.zoom,s}render(){this.r.render(this.scene,this.cam)}};var Zs=Math.PI*2,Qu=new Map;function te(i){if(Array.isArray(i))return i;let t=Qu.get(i);if(!t){let e=i.replace("#","");e.length===3&&(e=e.replace(/./g,"$&$&")),t=[0,2,4].map(n=>parseInt(e.slice(n,n+2),16)/255),Qu.set(i,t)}return t}var At=(i,t)=>(i=te(i),i.map(e=>Math.max(0,Math.min(1,e*t)))),aM=new ne,Ky=new ei,jy=new _i,Qy=new U,gc=new U,ml=new U,gl=new U,td=new Bt,vn=class{constructor(){this.pos=[],this.nor=[],this.col=[],this.ex=[],this.idx=[],this.pt=0,this.c=[1,1,1],this.g=.25,this.gl=0,this.stack=[new ne]}part(t){return this.pt=t,this}paint(t,e){return this.c=te(t),e!==void 0&&(this.g=e),this}glow(t){return this.gl=t,this}push(t=0,e=0,n=0,s=0,a=0,r=0,o=1){let l=new ne;return typeof o=="number"?gc.set(o,o,o):gc.set(...o),l.compose(Qy.set(t,e,n),Ky.setFromEuler(jy.set(s,a,r)),gc),l.premultiply(this.stack[this.stack.length-1]),this.stack.push(l),this}pop(){return this.stack.pop(),this}at(t,e,n,s,a,r,o,l){return typeof s=="function"?(l=s,s=a=r=0,o=1):typeof o=="function"&&(l=o,o=1),this.push(t,e,n,s,a,r,o),l(this),this.pop(),this}raw(t,e,n){let s=this.stack[this.stack.length-1],a=this.pos.length/3;td.getNormalMatrix(s);let r=s.determinant()<0;for(let o=0;o<t.length;o++){let l=t[o];ml.set(l[0],l[1],l[2]).applyMatrix4(s),gl.set(l[3],l[4],l[5]).applyMatrix3(td).normalize(),this.pos.push(ml.x,ml.y,ml.z),this.nor.push(gl.x,gl.y,gl.z);let h=n?n(l,o):this.c;this.col.push(h[0],h[1],h[2]),this.ex.push(this.pt,this.g,this.gl)}for(let o=0;o<e.length;o+=3)r?this.idx.push(a+e[o],a+e[o+2],a+e[o+1]):this.idx.push(a+e[o],a+e[o+1],a+e[o+2]);return this}lathe(t,{seg:e=18,sx:n=1,sz:s=1,tint:a,a0:r=0,a1:o=Zs,smooth:l=.6}={}){let h=t.length,c=[],f=[],d=o-r>Zs-.001,p=e+1,u=[];for(let y=0;y<h;y++){let m=y>0?[t[y][0]-t[y-1][0],t[y][1]-t[y-1][1]]:null,g=y<h-1?[t[y+1][0]-t[y][0],t[y+1][1]-t[y][1]]:null,M=w=>{let v=Math.hypot(w[0],w[1])||1;return[w[1]/v,-w[0]/v]},E=m&&M(m),b=g&&M(g);if(E&&b&&E[0]*b[0]+E[1]*b[1]<l)u.push([y,E],[y,b]);else{let w=[(E?E[0]:0)+(b?b[0]:0),(E?E[1]:0)+(b?b[1]:0)],v=Math.hypot(w[0],w[1])||1;u.push([y,[w[0]/v,w[1]/v]])}}for(let[y,m]of u)for(let g=0;g<p;g++){let M=r+(o-r)*g/e,E=Math.sin(M),b=Math.cos(M),w=t[y][0];c.push([w*E*n,t[y][1],w*b*s,m[0]*E/n,m[1],m[0]*b/s,M,y])}for(let y=0;y+1<u.length;y++)if(u[y][0]!==u[y+1][0])for(let m=0;m<e;m++){let g=y*p+m,M=g+p,E=t[u[y][0]][0],b=t[u[y+1][0]][0];E>1e-5&&f.push(g,g+1,M+1),b>1e-5&&f.push(g,M+1,M)}return this.raw(c,f,a&&(y=>a(y[1],y[6],y[7])||this.c))}ball(t,e=0,n=0,s=0,a=1,r=1,o=1,l=11,h){let c=[],f=[],d=Math.max(6,Math.round(l*.7)),p=l+1;for(let u=0;u<=d;u++)for(let y=0;y<p;y++){let m=Math.PI*u/d,g=Zs*y/l,M=Math.sin(m),E=M*Math.sin(g),b=Math.cos(m),w=M*Math.cos(g);c.push([e+t*a*E,n+t*r*b,s+t*o*w,E/a,b/r,w/o,E,b,w])}for(let u=0;u<d;u++)for(let y=0;y<l;y++){let m=u*p+y,g=m+p;u>0&&f.push(m,g,m+1),u<d-1&&f.push(m+1,g,g+1)}return this.raw(c,f,h&&(u=>h(u[6],u[7],u[8])||this.c))}box(t,e,n,s=0,a=0,r=0,o=.02,l=2,h){o=Math.min(o,t*.5,e*.5,n*.5);let c=[],f=[],d=[t/2-o,e/2-o,n/2-o],p=l*2+1,u=p+1,y=[];for(let g=0;g<=l;g++)y.push([-1,g/l]);for(let g=0;g<=l;g++)y.push([1,g/l]);let m=[[0,1,2,1],[0,1,2,-1],[1,2,0,1],[1,2,0,-1],[2,0,1,1],[2,0,1,-1]];for(let[g,M,E,b]of m){let w=c.length;for(let v=0;v<u;v++)for(let x=0;x<u;x++){let T=[0,0,0],C=[0,0,0],R=y[v][0]<0?-(1-y[v][1]):y[v][1],N=y[x][0]<0?-(1-y[x][1]):y[x][1];C[g]=Math.tan(R*Math.PI/4),C[M]=Math.tan(N*Math.PI/4),C[E]=b;let z=Math.hypot(C[0],C[1],C[2]);C[0]/=z,C[1]/=z,C[2]/=z,T[g]=y[v][0]*d[g]+C[g]*o,T[M]=y[x][0]*d[M]+C[M]*o,T[E]=b*d[E]+C[E]*o,c.push([s+T[0],a+T[1],r+T[2],C[0],C[1],C[2],T[0],T[1],T[2]])}for(let v=0;v<p;v++)for(let x=0;x<p;x++){let T=w+v*u+x,C=T+u;b>0?f.push(T,C,C+1,T,C+1,T+1):f.push(T,C+1,C,T,T+1,C+1)}}return this.raw(c,f,h&&(g=>h(g[6],g[7],g[8],g[3],g[4],g[5])||this.c))}limb(t,e,n,s=n,a=9){let r=new U(...t),o=new U(...e),l=o.clone().sub(r),h=l.length(),c=new ei().setFromUnitVectors(new U(0,1,0),l.normalize()),f=new ne().compose(r,c,new U(1,1,1));f.premultiply(this.stack[this.stack.length-1]),this.stack.push(f);let d=[];for(let p=0;p<=3;p++){let u=-Math.PI/2+Math.PI/2*p/3;d.push([Math.max(0,n*Math.cos(u)),n*Math.sin(u)])}for(let p=0;p<=3;p++){let u=Math.PI/2*p/3;d.push([Math.max(0,s*Math.cos(u)),h+s*Math.sin(u)])}return this.lathe(d,{seg:a,smooth:-1}),this.stack.pop(),this}cyl(t,e,n=0,s=0,a=0,r=t,o=14,l=.12){let h=Math.min(t,r,e/2)*l;return this.at(n,s,a,c=>c.lathe([[0,0],[t-h,0],[t,h],[r,e-h],[r-h,e],[0,e]],{seg:o}))}torus(t,e,n=18,s=6,a=Zs,r){let o=[],l=[],h=s+1;for(let c=0;c<=n;c++)for(let f=0;f<h;f++){let d=a*c/n,p=Zs*f/s,u=Math.cos(p),y=Math.sin(p);o.push([(t+e*u)*Math.cos(d),(t+e*u)*Math.sin(d),e*y,u*Math.cos(d),u*Math.sin(d),y,d,p])}for(let c=0;c<n;c++)for(let f=0;f<s;f++){let d=c*h+f,p=d+h;l.push(d,p,p+1,d,p+1,d+1)}return this.raw(o,l,r&&(c=>r(c[6],c[7])||this.c))}tube(t,e,n=7,s){let a=t.map(d=>new U(...d)),r=a.length>2?new Ea(a):new Aa(a[0],a[1]),o=a.length>2?(a.length-1)*4:1,l=r.computeFrenetFrames(o,!1),h=[],c=[],f=n+1;for(let d=0;d<=o;d++){let p=r.getPointAt(d/o),u=l.normals[d],y=l.binormals[d],m=e*(s?s(d/o):1);for(let g=0;g<f;g++){let M=Zs*g/n,E=Math.cos(M),b=Math.sin(M),w=u.x*E+y.x*b,v=u.y*E+y.y*b,x=u.z*E+y.z*b;h.push([p.x+w*m,p.y+v*m,p.z+x*m,w,v,x])}}for(let d=0;d<o;d++)for(let p=0;p<n;p++){let u=d*f+p,y=u+f;c.push(u,u+1,y+1,u,y+1,y)}return this.raw(h,c)}cut(t,e,n=0){let s=Pa.triangulateShape(t.map(l=>new Jt(l[0],l[1])),[]),a=[],r=[],o=t.length;for(let l of[1,-1]){let h=a.length;for(let c of t)a.push([c[0],c[1],n+l*e/2,0,0,l]);for(let c of s)l>0?r.push(h+c[0],h+c[1],h+c[2]):r.push(h+c[0],h+c[2],h+c[1])}for(let l=0;l<o;l++){let h=t[l],c=t[(l+1)%o],f=c[0]-h[0],d=c[1]-h[1],p=Math.hypot(f,d)||1,u=a.length;for(let[y,m]of[[h,1],[c,1],[c,-1],[h,-1]])a.push([y[0],y[1],n+m*e/2,d/p,-f/p,0]);r.push(u,u+3,u+2,u,u+2,u+1)}return this.raw(a,r)}sheet(t,e=8,n=8,s){let a=[],r=[],o=n+1,l=.001;for(let h of[1,-1]){let c=a.length;for(let f=0;f<=e;f++)for(let d=0;d<=n;d++){let p=f/e,u=d/n,y=t(p,u),m=t(Math.min(1,p+l),u),g=t(p,Math.min(1,u+l)),M=t(Math.max(0,p-l),u),E=t(p,Math.max(0,u-l)),b=m[0]-M[0],w=m[1]-M[1],v=m[2]-M[2],x=g[0]-E[0],T=g[1]-E[1],C=g[2]-E[2],R=w*C-v*T,N=v*x-b*C,z=b*T-w*x,L=Math.hypot(R,N,z)||1;R*=h/L,N*=h/L,z*=h/L,a.push([y[0]+R*.002,y[1]+N*.002,y[2]+z*.002,R,N,z,p,u])}for(let f=0;f<e;f++)for(let d=0;d<n;d++){let p=c+f*o+d,u=p+o;h>0?r.push(p,u,u+1,p,u+1,p+1):r.push(p,u+1,u,p,p+1,u+1)}}return this.raw(a,r,s&&(h=>s(h[6],h[7])||this.c))}build(){let t=new ii,e=this.pos.length/3;t.setAttribute("position",new Se(new Float32Array(this.pos),3));let n=new Int8Array(e*4),s=new Uint8Array(e*4),a=new Uint8Array(e*4);for(let r=0;r<e;r++){for(let o=0;o<3;o++)n[r*4+o]=Math.round(this.nor[r*3+o]*127),s[r*4+o]=Math.round(this.col[r*3+o]*255);a[r*4]=this.ex[r*3],a[r*4+1]=Math.round(this.ex[r*3+1]*255),a[r*4+2]=Math.round(Math.min(1,this.ex[r*3+2])*255)}return t.setAttribute("normal",new Se(n,4,!0)),t.setAttribute("aCol",new Se(s,4,!0)),t.setAttribute("aEx",new Se(a,4,!1)),t.setIndex(e>65535?new Se(new Uint32Array(this.idx),1):new Se(new Uint16Array(this.idx),1)),t}};var Xi=Math.PI*2,ht=Math.PI;var Ks=12,tx=1.1,xc=.255,nd=[[0,.3,0],[0,.88,0],[-.19,.77,0],[.19,.77,0],[-.09,.32,0],[.09,.32,0],[0,1.115,.2],[-.09,1.19,.2],[.09,1.19,.2],[0,1,.22],[0,.99,.22],[0,1.3,0]],sd=["#fbe0cb","#f3cdb0","#e8b894","#d49a72","#b87a50","#96603c","#74472c","#57341f"],ex=["#2a1c14","#4a2f1c","#7a4e28","#b5803c","#d9b25c","#a2401e","#8d8a86","#d8d4cc","#1a1616"],ai="#f4efe6",ix="#1c1614",Wi="#d9a441",rn="#aab0b6",nx={m:[[0,.26],[.165,.27],[.198,.33],[.2,.46],[.212,.62],[.2,.74],[.14,.83],[.075,.87],[0,.88]],f:[[0,.26],[.185,.27],[.222,.36],[.19,.49],[.152,.6],[.168,.7],[.142,.79],[.085,.845],[.06,.875],[0,.88]],o:[[0,.26],[.17,.27],[.205,.34],[.2,.48],[.19,.62],[.182,.73],[.135,.82],[.072,.87],[0,.88]],round:[[0,.22],[.2,.235],[.285,.34],[.312,.48],[.29,.62],[.235,.74],[.15,.835],[.08,.87],[0,.88]]};function sx(i){let t={body:"o",w:1,h:1,skin:null,tok:[],raw:i};for(let e of i.trim().split(/\s+/)){let[n,s]=[e.split(":")[0],e.includes(":")?e.slice(e.indexOf(":")+1):void 0];n==="m"||n==="f"||n==="o"?t.body=n:n==="kid"?t.kid=!0:n==="baby"?t.kid=t.baby=!0:n==="thin"?t.w*=.86:n==="big"?(t.w*=1.16,t.h*=1.08):n==="huge"?(t.w*=1.5,t.h*=1.2,t.round=!0):n==="round"?t.round=!0:n==="tall"?t.h*=1.13:n==="short"&&!s?t.h*=.9:n==="tiny"?t.h*=.8:/^s[1-8]$/.test(n)?t.skin=sd[+n[1]-1]:n==="skin"?t.skin=s:t.tok.push([n,s])}return t}function js(i){let t=2166136261;for(let e=0;e<i.length;e++)t=Math.imul(t^i.charCodeAt(e),16777619);return t>>>0}var bc=class extends vn{constructor(t,e){super(),this.spec=t;let n=e||1;this.rnd=()=>(n=Math.imul(n^n>>>15,739982445),n=Math.imul(n^n>>>12,695872825),((n^=n>>>15)>>>0)/4294967296),this.pick=s=>s[Math.floor(this.rnd()*s.length)%s.length],this.skin=t.skin||this.pick(sd),this.prof=nx[t.round?"round":t.body].map(s=>[s[0]*t.w,s[1]]),this.sz=t.round?.92:.82,this.pose={armL:[0,0,0],armR:[0,0,0]},this.meta={bob:1},this.top=null,this.legs="#3a3f4a",this.shoes="#2a2220",this.sleeve=1,this.hands=this.skin}R(t){let e=this.prof;for(let n=1;n<e.length;n++)if(t<=e[n][1]){let s=(t-e[n-1][1])/Math.max(1e-6,e[n][1]-e[n-1][1]);return e[n-1][0]+(e[n][0]-e[n-1][0])*s}return 0}patch(t,e,n,s,a=.006,r=.2,o=0,l=6,h=8){this.paint(s,r);let c=typeof n=="function"?n:()=>n;return this.sheet((f,d)=>{let p=t+(e-t)*d,u=o+(f-.5)*2*c(d),y=this.R(p)+a;return[y*Math.sin(u),p,y*Math.cos(u)*this.sz+a*.5]},l,h)}hz(t,e){let n=xc*xc-t*t-(e/.97)**2;return Math.sqrt(Math.max(0,n))*.96}head(t){return this.part(1),this.push(0,tx,0),t(this),this.pop(),this}shell(t,e,{r:n=.27,puff:s=0,seg:a=22,rows:r=6,g:o=.35,wave:l=0}={}){let h=[],c=[],f=a+1,d=te(t);for(let p=0;p<=r;p++)for(let u=0;u<f;u++){let y=Xi*u/a,m=Math.abs(y>ht?y-Xi:y),g=p/r,M=g*e(m),E=n*(1+s*Math.sin(g*ht*.8))*(g>.92?.965:1)*(1+l*Math.sin(y*9+g*5)),b=Math.sin(M)*Math.sin(y),w=Math.cos(M),v=Math.sin(M)*Math.cos(y);h.push([E*b,E*w*.985,E*v*.97,b,w,v,g,y])}for(let p=0;p<r;p++)for(let u=0;u<a;u++){let y=p*f+u,m=y+f;p&&c.push(y,m,y+1),c.push(y+1,m,m+1)}this.paint(t,o),this.head(p=>p.raw(h,c,u=>{let y=1-.28*u[6]+.07*Math.sin(u[7]*13);return d.map(m=>Math.min(1,m*y))}))}hand(t,e,n=1){let s=n>0?"armR":"armL";this.pose[s]=t,this.part(n>0?3:2);let a=this.spec.w;this.push(n*.245*a,.45,.03),this.push(0,0,0,-t[0],0,0),this.push(0,0,0,0,0,-t[2]),e(this),this.pop().pop().pop()}},Fe=(i,t,e)=>n=>n<1.1?i+(t-i)*ed((n-.55)/.55):t+(e-t)*ed((n-1.1)/1.2),ed=i=>(i=Math.max(0,Math.min(1,i)),i*i*(3-2*i)),ds={bald(){},short(i,t){i.shell(t,Fe(.92,1.35,2))},crop(i,t){i.shell(t,Fe(.8,1.35,1.95),{r:.262})},side(i,t){i.head(e=>e.paint(t,.3).sheet((n,s)=>{let a=ht*.39+n*ht*1.22,r=Math.min(1,Math.min(n,1-n)*7),o=.125*(.3+.7*r),l=o-s*(o+.15),h=.255*Math.sqrt(Math.max(.05,1-(l/.25)**2)),c=h-.008+.038*Math.pow(Math.sin(ht*s),.55)*(.45+.55*r);return[Math.sin(a)*c,l,Math.cos(a)*c*.97]},28,9,n=>At(t,.95+.09*Math.sin(n*78))))},comb(i,t){ds.side(i,t),i.head(e=>{e.paint(t,.4);for(let n=0;n<6;n++)e.tube([[-.2,.15-n*.004,.1-n*.055],[-.08,.262,.1-n*.05],[.09,.262,.1-n*.05],[.19,.17,.1-n*.055]],.007,5)})},parted(i,t){i.shell(t,Fe(.98,1.4,2),{puff:.05}),i.head(e=>e.paint(t,.4).at(.07,.2,.1,.5,0,-.35,n=>n.ball(.13,0,0,0,1.3,.45,.9,12)))},curly(i,t){i.shell(t,Fe(.95,1.5,2.1),{puff:.05}),i.head(e=>{e.paint(t,.25);for(let n=0;n<26;n++){let s=n*2.4,a=.25+n/26*1.35;a>.95&&Math.cos(s)>.55||e.ball(.075,.25*Math.sin(a)*Math.sin(s),.25*Math.cos(a),.24*Math.sin(a)*Math.cos(s),1,1,1,8)}})},afro(i,t){i.shell(t,Fe(.95,1.5,2.1),{r:.272,g:.05}),i.head(e=>e.paint(t,.05).ball(.36,0,.12,-.15,1,.9,.86,18)),i.meta.tall=.14},bob(i,t){i.shell(t,Fe(.95,2.1,2.25),{puff:.1,r:.276}),i.head(e=>e.paint(t,.35).at(0,.175,.175,.62,0,0,n=>n.ball(.2,0,0,0,1,.32,.42,14)))},bangs(i,t){ds.long(i,t),i.head(e=>e.paint(t,.35).at(0,.165,.185,.7,0,0,n=>n.ball(.21,0,0,0,1,.38,.36,14)))},long(i,t){i.shell(t,Fe(.92,1.75,2.3),{puff:.06,r:.274}),i.head(e=>{e.paint(t,.35),e.sheet((n,s)=>{let a=ht*.62+n*ht*.76,r=-.02-s*.42,o=.272+.02*Math.sin(s*3);return[Math.sin(a)*o*(1+s*.08),r,Math.cos(a)*o*.95-s*.02]},10,6,(n,s)=>At(t,1-s*.3+.08*Math.sin(n*40)))})},pony(i,t){i.shell(t,Fe(.92,1.5,2)),i.head(e=>{e.paint(t,.4),e.tube([[0,.12,-.24],[.02,.1,-.38],[.03,-.08,-.42],[.01,-.26,-.36]],.075,8,n=>n<.2?.7+n*1.6:1.05-n*.8),e.paint("#c33",.4).at(0,.115,-.27,0,0,0,n=>n.torus(.045,.018,12,6))})},bun(i,t){i.shell(t,Fe(.9,1.45,2)),i.head(e=>e.paint(t,.35).ball(.115,0,.275,-.08,1,.85,1,12)),i.meta.tall=.08},lowbun(i,t){i.shell(t,Fe(.9,1.5,2.1)),i.head(e=>e.paint(t,.35).ball(.11,0,-.06,-.29,1.1,1,.8,12))},pigtails(i,t){i.shell(t,Fe(.92,1.5,2.05)),i.head(e=>{for(let n of[-1,1])e.paint(t,.4).tube([[n*.24,.06,-.05],[n*.36,.05,-.05],[n*.39,-.1,-.03],[n*.35,-.22,0]],.06,8,s=>1.05-s*.6),e.paint("#e55",.5).ball(.04,n*.27,.06,-.05)})},mohawk(i,t){i.shell(At(i.skin,.75),Fe(.85,1.4,1.9),{r:.259}),i.head(e=>{e.paint(t,.4);for(let n=0;n<7;n++){let s=-.55+n*.36;e.at(0,.24*Math.cos(s),.24*-Math.sin(s)+.02,-s,0,0,a=>a.lathe([[.075,-.02],[.062,.12],[0,.3-Math.abs(n-2)*.03]],{seg:7,sx:.62}))}}),i.meta.tall=.2},spiky(i,t){i.shell(t,Fe(.9,1.4,2)),i.head(e=>{e.paint(t,.4);for(let n=0;n<16;n++){let s=n*2.4,a=.15+n/16*1;a>.85&&Math.cos(s)>.6||e.at(.22*Math.sin(a)*Math.sin(s),.22*Math.cos(a),.22*Math.sin(a)*Math.cos(s),0,0,0,r=>{r.push(0,0,0,a*Math.cos(s),0,-a*Math.sin(s)),r.lathe([[.06,0],[0,.17]],{seg:7}),r.pop()})}}),i.meta.tall=.1},pomp(i,t){i.shell(t,Fe(.9,1.4,2)),i.head(e=>e.paint(t,.75).at(0,.25,.1,-.25,0,0,n=>n.ball(.16,0,0,0,1.05,.7,1.1,14))),i.meta.tall=.09},mullet(i,t){i.shell(t,Fe(.82,1.35,2.35),{puff:.03}),i.head(e=>e.paint(t,.4).sheet((n,s)=>{let a=ht*.72+n*ht*.56;return[Math.sin(a)*.27,-.05-s*.3,Math.cos(a)*.27-s*.07]},8,4))},beehive(i,t){i.shell(t,Fe(.92,1.6,2.1)),i.head(e=>e.paint(t,.4).lathe([[.2,.1],[.245,.2],[.235,.34],[.18,.46],[.09,.53],[0,.545]],{seg:18,tint:(n,s)=>At(t,.86+.16*Math.sin(n*60+s))})),i.meta.tall=.3},perm(i,t){i.head(e=>{e.paint(t,.15);for(let n=0;n<38;n++){let s=n*2.4,a=.1+n/38*1.75;a>.95&&Math.cos(s)>.42||e.ball(.08,.265*Math.sin(a)*Math.sin(s),.03+.265*Math.cos(a),.25*Math.sin(a)*Math.cos(s)-.02,1,1,1,7)}}),i.meta.tall=.06},braids(i,t){i.shell(t,Fe(.95,1.7,2.1)),i.head(e=>{for(let n of[-1,1])for(let s=0;s<6;s++)e.paint(At(t,s%2?1:.82),.4).ball(.05-s*.004,n*.25,-.08-s*.065,.05,1,.9,.8,8)})},wild(i,t){i.shell(t,Fe(.9,1.6,2.2),{puff:.12}),i.head(e=>{e.paint(t,.2);for(let n=0;n<22;n++){let s=n*2.4+.5,a=.3+n/22*1.4;if(Math.cos(s)>.5&&a>.8)continue;let r=o=>[o*Math.sin(a)*Math.sin(s),o*Math.cos(a),o*Math.sin(a)*Math.cos(s)];e.tube([r(.24),r(.33),r(.42).map((o,l)=>o+(l===1?.02:0))],.014,4)}}),i.meta.tall=.12}},Js={glasses(i,t=ix){i.head(e=>{e.paint(t,.7);for(let n of[-1,1])e.at(n*.09,.015,i.hz(.09,.015)+.022,0,n*.28,0,s=>s.torus(.062,.0105,20,6));e.tube([[-.03,.02,.262],[.03,.02,.262]],.009,5);for(let n of[-1,1])e.tube([[n*.15,.02,.225],[n*.262,.02,.03]],.009,5)})},shades(i,t="#111"){i.meta.noEyes=!0,i.head(e=>{e.paint(t,1);for(let n of[-1,1])e.at(n*.088,.015,i.hz(.09,0)+.012,0,n*.3,0,s=>s.box(.135,.095,.03,0,0,0,.03));e.box(.1,.018,.02,0,.045,.255,.006);for(let n of[-1,1])e.tube([[n*.15,.04,.21],[n*.262,.03,.02]],.01,5)})},monocle(i){i.head(t=>{t.paint(Wi,.9).at(.09,.015,i.hz(.09,0)+.02,0,.28,0,e=>e.torus(.06,.012,20,6)),t.tube([[.14,-.02,.22],[.18,-.16,.2],[.15,-.26,.17]],.005,4)})},beard(i,t){i.head(e=>{let n=t||i.hairC;e.paint(n,.15),e.sheet((s,a)=>{let r=(s-.5)*2.9,o=1.66+a*1.1,l=.268+.035*Math.sin(a*ht);return[l*Math.sin(o)*Math.sin(r),l*Math.cos(o),l*Math.sin(o)*Math.cos(r)*.98]},12,7,(s,a)=>At(n,.85+.2*Math.sin(s*50+a*9)))}),i.meta.beard=!0},bigbeard(i,t){Js.beard(i,t),i.head(e=>{let n=t||i.hairC;e.paint(n,.12),e.at(0,-.2,.15,.25,0,0,s=>s.lathe([[0,-.3],[.09,-.2],[.17,-.03],[.14,.08],[0,.1]],{seg:14,sz:.6}))})},goatee(i,t){i.head(e=>e.paint(t||i.hairC,.2).ball(.06,0,-.19,.175,.9,1.1,.7,10))},stache(i,t){i.head(e=>{e.paint(t||i.hairC,.3);for(let n of[-1,1])e.tube([[n*.008,-.055,.262],[n*.06,-.06,.252],[n*.115,-.045,.225]],.024,6,s=>1-s*.7)})},bigstache(i,t){i.head(e=>{e.paint(t||i.hairC,.3);for(let n of[-1,1])e.tube([[n*.005,-.05,.265],[n*.08,-.085,.258],[n*.16,-.06,.22],[n*.19,0,.2]],.033,7,s=>1.05-s*.8)})},patch(i){i.head(t=>{t.paint("#15110f",.5).ball(.06,.09,.012,i.hz(.09,0)-.005,1,1,.4,12),t.at(0,.03,0,1.45,0,.35,e=>e.torus(.262,.009,28,5))})},lips(i,t="#c22340"){i.meta.lips=t},blush(i,t="#f08a80"){i.head(e=>{e.paint(t,.1);for(let n of[-1,1])e.ball(.036,n*.145,-.055,i.hz(.145,.055)-.004,1.2,.8,.25,10)})},freckles(i){i.head(t=>{t.paint(At(i.skin,.72),.1);for(let e of[-1,1])for(let[n,s]of[[.11,-.04],[.14,-.06],[.125,-.085],[.16,-.035]])t.ball(.008,e*n,s,i.hz(n,s),1,1,.5,6)})},wrinkles(i){i.head(t=>{t.paint(At(i.skin,.78),.1);for(let e of[-1,1])t.tube([[e*.13,-.02,i.hz(.13,.02)+.002],[e*.155,-.045,i.hz(.155,.045)+.002]],.004,4),t.tube([[e*.075,-.05,i.hz(.075,.05)+.003],[e*.1,-.11,i.hz(.1,.11)+.003]],.005,4);t.tube([[-.07,.15,i.hz(.07,.15)+.002],[.07,.15,i.hz(.07,.15)+.002]],.004,4)})},mole(i){i.head(t=>t.paint("#3a2018",.3).ball(.013,.1,-.085,i.hz(.1,.085),1,1,.8,6))},clownface(i){i.head(t=>{t.paint("#e0231c",.7).ball(.062,0,-.02,.265,1,1,1,12);for(let e of[-1,1])t.paint("#3a7bd5",.3).ball(.06,e*.09,.045,i.hz(.09,.045)-.012,.8,1.6,.3,10)}),i.meta.lips="#e0231c",i.meta.bigmouth=1.6},mask(i,t="#e8f0f2"){i.head(e=>e.paint(t,.2).ball(.14,0,-.1,.15,1.05,.72,.95,14)),i.meta.noMouth=!0},nose(i,t){i.head(e=>e.paint(t||At(i.skin,.95),.4).ball(.06,0,-.02,.265,.9,1,1.1,10))},bandage(i){i.head(t=>{t.paint("#efe6d6",.1);for(let e=0;e<4;e++)t.at(0,.1+e*.032,0,1.5+e*.06,.05*e,.1-e*.05,n=>n.torus(.235-e*.022,.026,26,6));t.paint("#c33",.3).ball(.03,.12,.14,.2,1,1,.4,8)})},smoke(i){i.head(t=>{t.paint("#f4f0e8",.2).at(.05,-.1,.25,1.45,0,.25,e=>{e.cyl(.013,.12,0,0,0,.013,8),e.paint("#d08a3c",.2).cyl(.0135,.035,0,0,0,.0135,8),e.paint("#ff7a30").glow(1).ball(.013,0,.122,0,1,1,1,6),e.glow(0)})}),i.meta.smoke=!0},pipe(i){i.head(t=>{t.paint("#4a2a18",.7),t.tube([[.05,-.1,.25],[.1,-.13,.34],[.12,-.12,.38]],.012,6),t.cyl(.032,.07,.125,-.13,.39,.038,10)}),i.meta.smoke=!0}},Ri={cap(i,t="#b33"){i.shell(t,e=>e<1.2?1:1.32,{r:.285,g:.2}),i.head(e=>{e.paint(At(t,.85),.2).sheet((n,s)=>{let a=(n-.5)*1.9,r=.255+s*.17*Math.cos((n-.5)*2.4);return[Math.sin(a)*r,.145-s*.02+.02*Math.cos(a*1.5),Math.cos(a)*r]},10,3),e.ball(.018,0,.285,0)})},backcap(i,t="#345"){i.push(0,0,0,0,ht,0),Ri.cap(i,t),i.pop()},beanie(i,t="#5a6b3a"){i.shell(t,()=>1.18,{r:.288,g:.1,puff:.04}),i.head(e=>{e.paint(At(t,.78),.1).at(0,.115,0,ht/2,0,0,n=>n.torus(.262,.03,26,8))})},pompom(i,t="#c33"){Ri.beanie(i,t),i.head(e=>e.paint(ai,.05).ball(.06,0,.32,0)),i.meta.tall=.1},sunhat(i,t="#e3c88a"){i.head(e=>{e.paint(t,.15),e.lathe([[.46,.09],[.47,.1],[.27,.13],[.26,.2],[.2,.3],[.1,.33],[0,.335]],{seg:28}),e.lathe([[.46,.09],[.26,.115]].reverse(),{seg:28}),e.paint("#b8463a",.4).at(0,.155,0,ht/2,0,0,n=>n.torus(.264,.02,28,6))}),i.meta.tall=.07},cowboy(i,t="#8a5a34"){i.head(e=>{e.paint(t,.25),e.sheet((n,s)=>{let a=n*Xi,r=.24+s*.22,o=Math.abs(Math.sin(a))**2*s*.13;return[Math.sin(a)*r,.13+o,Math.cos(a)*r*.92]},30,4),e.lathe([[.25,.12],[.24,.22],[.2,.34],[.12,.37],[0,.34]],{seg:20,sz:.86}),e.paint("#2a1a10",.4).at(0,.155,0,ht/2,0,0,[1,.88,1],n=>n.torus(.252,.016,26,6))}),i.meta.tall=.12},hardhat(i,t="#f2b71c"){i.shell(t,e=>e<1?1.12:1.25,{r:.3,g:.7}),i.head(e=>{e.paint(t,.7).lathe([[.27,.115],[.34,.105],[.345,.115],[.28,.13]],{seg:26}),e.box(.05,.03,.44,0,.285,-.01,.015)})},chef(i){i.head(t=>{t.paint(ai,.1),t.lathe([[.25,.1],[.25,.26],[.31,.34],[.32,.44],[.24,.52],[0,.54]],{seg:20,tint:(e,n)=>At(ai,.93+.07*Math.sin(n*10))})}),i.meta.tall=.27},party(i,t="#e5397f"){i.head(e=>{e.at(.05,.2,0,0,0,-.2,n=>{n.lathe([[.15,0],[0,.34]],{seg:18,tint:(s,a)=>Math.sin(s*50+a*2)>0?te(t):te("#ffe066")}),n.paint("#fff",.1).ball(.04,0,.35,0)})}),i.meta.tall=.3},shower(i,t="#9fd3e0"){i.shell(t,()=>1.35,{r:.31,puff:.12,g:.75,wave:.02}),i.head(e=>e.paint(At(t,1.15),.4).at(0,.055,0,ht/2,0,0,n=>n.torus(.272,.022,26,6))),i.meta.tall=.06},night(i,t="#7d8fc7"){i.shell(t,()=>1.2,{r:.285,g:.1}),i.head(e=>{e.paint(t,.1).tube([[0,.24,0],[.12,.34,-.02],[.26,.26,0],[.31,.1,.03]],.13,9,n=>1-n*.86),e.paint(ai,.1).ball(.05,.315,.07,.03),e.paint(ai,.1).at(0,.11,0,ht/2,0,0,n=>n.torus(.262,.03,24,6))}),i.meta.tall=.08},tiara(i){i.head(t=>{t.paint("#f2d98a",1),t.at(0,.17,.06,.25,0,0,e=>{e.torus(.2,.01,20,5,ht);for(let n=0;n<7;n++){let s=ht*(.2+.6*n/6);e.ball(n===3?.032:.02,Math.cos(s)*.2,Math.sin(s)*.2+.025,0,1,1.4,.6,8)}})}),i.meta.tall=.1},crown(i,t="#e8b53a"){i.head(e=>{e.paint(t,1),e.lathe([[.2,.17],[.215,.17],[.23,.27],[.21,.27]],{seg:24});for(let n=0;n<7;n++){let s=n/7*Xi;e.at(Math.sin(s)*.22,.26,Math.cos(s)*.22,0,s,0,a=>a.lathe([[.05,0],[0,.11]],{seg:4,sz:.3})),e.paint(n%2?"#c33":"#36c",1).ball(.02,Math.sin(s)*.226,.215,Math.cos(s)*.226),e.paint(t,1)}}),i.meta.tall=.14},veilblack(i){i.head(t=>{t.paint("#17151a",.3).at(.03,.22,0,.1,0,-.15,e=>{e.cyl(.2,.05,0,0,0,.17,18)}),t.paint("#17151a",.2).sheet((e,n)=>{let s=(e-.5)*2.6,a=.285;return[Math.sin(s)*a,.2-n*.13,Math.cos(s)*a]},10,2)}),i.meta.tall=.03},goggles(i){i.head(t=>{t.paint("#5a3a20",.3).at(0,.14,0,ht/2,0,0,e=>e.torus(.258,.016,26,5));for(let e of[-1,1])t.paint("#b8842a",.9).at(e*.075,.145,.225,.3,e*.25,0,n=>n.torus(.05,.016,16,6)),t.paint("#e07a3a",1).ball(.045,e*.075,.145,.222,1,1,.4,10)})},curlers(i){i.head(t=>{for(let e=0;e<11;e++){let n=-1.9+e%4*1.27,s=.35+Math.floor(e/4)*.42;t.paint(e%2?"#f29ab8":"#8ad0e0",.4).at(.27*Math.sin(s)*Math.sin(n),.27*Math.cos(s),.26*Math.sin(s)*Math.cos(n),0,n,ht/2,a=>a.cyl(.042,.13,0,-.065,0,.042,10))}}),i.meta.tall=.04},veil(i){i.head(t=>{t.paint("#fbf8f2",.15),t.sheet((e,n)=>{let s=ht*.5+e*ht,a=.27+n*.14;return[Math.sin(s)*a,.2-n*.95+(1-n)*.05*Math.sin(e*ht),Math.cos(s)*a-.04]},16,8,(e,n)=>At("#fbf8f2",.93+.07*Math.sin(e*40))),t.paint("#fff",.2);for(let e=0;e<7;e++)t.ball(.036,Math.cos(ht*e/6)*.2,.2+.05*Math.sin(ht*e/6),.06,1,1,1,7)})},helmet(i,t="#3f7fd0"){i.shell(t,e=>e<1?1:1.4,{r:.305,g:.8,puff:.03}),i.head(e=>{e.paint(At(t,.4),.3);for(let n of[-1,0,1])e.at(n*.1,.27,.02,0,0,-n*.35,s=>s.box(.03,.02,.3,0,.02,0,.01));e.paint("#222",.3);for(let n of[-1,1])e.tube([[n*.26,.05,.03],[n*.2,-.16,.1],[0,-.262,.1]],.009,5)})},motohelmet(i,t="#c22"){i.shell(t,e=>e<.85?1:2.4,{r:.315,g:.95}),i.head(e=>{e.paint(t,.95).ball(.13,0,-.18,.18,1.5,.55,.9,14)})},football(i,t="#234a8c"){Ri.motohelmet(i,t),i.head(e=>{e.paint("#ddd",.8);for(let n of[-.02,-.1,-.18])e.tube([[-.24,n,.18],[0,n-.01,.36],[.24,n,.18]],.013,6);e.tube([[0,0,.36],[0,-.2,.35]],.013,6)})},top(i,t="#1a1718"){i.head(e=>{e.paint(t,.6),e.lathe([[.35,.155],[.355,.17],[.23,.18],[.215,.5],[.205,.515],[0,.515]],{seg:24}),e.lathe([[0,.155],[.35,.155]].reverse(),{seg:24}),e.paint("#8a1a24",.5).cyl(.224,.06,0,.18,0,.222,24,0)}),i.meta.tall=.26},witch(i,t="#241c2e"){i.head(e=>{e.paint(t,.2),e.lathe([[.42,.13],[.42,.145],[.22,.17],[.14,.38],[.05,.6],[0,.66]],{seg:20}),e.lathe([[0,.13],[.42,.13]].reverse(),{seg:20}),e.paint("#8a5ac8",.4).cyl(.222,.05,0,.165,0,.205,20,0)}),i.meta.tall=.4},bowler(i,t="#1f1b1a"){i.head(e=>{e.paint(t,.5),e.lathe([[.33,.14],[.34,.165],[.25,.15],[.24,.24],[.17,.34],[0,.36]],{seg:24})}),i.meta.tall=.1},propeller(i){i.shell("#e33",()=>1.18,{r:.285,g:.3}),i.head(t=>{for(let e=0;e<6;e++)t.paint(["#e33","#fc3","#38c"][e%3],.3);t.paint("#fc3",.4).cyl(.012,.09,0,.27,0),t.paint("#38c",.5).at(0,.36,0,0,.5,0,e=>e.box(.34,.012,.05,0,0,0,.005))}),i.meta.tall=.12},cone(i){i.head(t=>{t.lathe([[.28,.12],[.28,.145],[.2,.145],[.05,.62],[0,.62]],{seg:20,tint:e=>e>.25&&e<.36||e>.45&&e<.52?te("#f7f2e8"):te("#f0662a")})}),i.meta.tall=.36},bucket(i,t="#8a97a0"){i.head(e=>{e.paint(t,.8),e.lathe([[.3,.02],[.31,.02],[.24,.4],[0,.4]],{seg:22})}),i.meta.tall=.15,i.meta.noEyes=!0},headband(i,t="#e33"){i.head(e=>e.paint(t,.1).at(0,.115,0,ht/2,0,0,n=>n.torus(.25,.026,26,6)))},bandana(i,t="#c33"){i.shell(t,()=>1.18,{r:.276,g:.1}),i.head(e=>{e.paint(t,.1);for(let n of[-1,1])e.at(0,.08,-.27,.4,n*.5,n*.5,s=>s.box(.05,.14,.012,0,-.06,0,.005))})},phones(i,t="#d33"){i.head(e=>{e.paint("#222",.6).at(0,0,0,0,0,0,n=>n.torus(.285,.016,22,6,ht));for(let n of[-1,1])e.paint(t,.6).at(n*.275,0,0,0,0,ht/2,s=>s.cyl(.075,.06,0,-.03,0,.075,14))})},antlers(i){i.head(t=>{t.paint("#7a4f2c",.3);for(let e of[-1,1])t.tube([[e*.09,.22,0],[e*.17,.36,0],[e*.16,.5,.02]],.02,6,n=>1.1-n*.4),t.tube([[e*.15,.33,0],[e*.27,.42,0]],.015,6);t.paint("#c22",.2).at(0,0,0,0,0,0,e=>e.torus(.268,.013,20,5,ht))}),i.meta.tall=.24},halo(i){i.head(t=>{t.paint("#ffe9a0",.8).glow(.9).at(0,.36,0,ht/2-.2,0,0,e=>e.torus(.15,.018,26,7)),t.glow(0)}),i.meta.tall=.14},horns(i,t="#b5202a"){i.head(e=>{e.paint(t,.8);for(let n of[-1,1])e.tube([[n*.12,.2,.06],[n*.18,.3,.07],[n*.15,.38,.1]],.036,8,s=>1.05-s)}),i.meta.tall=.12},viking(i){i.shell("#8c9298",()=>1.22,{r:.29,g:.9}),i.head(t=>{t.paint(Wi,.8).at(0,.1,0,ht/2,0,0,e=>e.torus(.275,.022,26,6)),t.paint("#efe4c8",.6);for(let e of[-1,1])t.tube([[e*.24,.14,0],[e*.38,.2,0],[e*.4,.38,.02]],.05,8,n=>1.05-n*.95)}),i.meta.tall=.12},grad(i){i.head(t=>{t.paint("#1b1a22",.3),t.lathe([[.25,.1],[.24,.22],[0,.23]],{seg:20}),t.at(0,.24,0,0,.6,0,e=>e.box(.46,.02,.46,0,0,0,.006)),t.paint("#e8b53a",.5).tube([[0,.255,0],[.24,.25,.12],[.25,.08,.13]],.009,5)}),i.meta.tall=.03},fez(i){i.head(t=>{t.paint("#a3202c",.1).lathe([[.17,.18],[.13,.4],[0,.41]],{seg:20}),t.paint("#e8b53a",.4).tube([[0,.41,0],[.13,.4,.02],[.15,.26,.03]],.009,5)}),i.meta.tall=.16},beret(i,t="#1e2a3a"){i.head(e=>{e.paint(t,.1).at(.04,.2,0,.1,0,-.22,n=>{n.ball(.25,0,0,0,1.12,.34,1.1,18),n.cyl(.012,.05,0,.07,0)})}),i.meta.tall=.04},visor(i,t="#2f7a4a"){i.head(e=>{e.paint(t,.6).at(0,.12,0,ht/2,0,0,n=>n.torus(.255,.02,26,6)),e.sheet((n,s)=>{let a=(n-.5)*2,r=.26+s*.17*Math.cos((n-.5)*2.4);return[Math.sin(a)*r,.125-s*.03,Math.cos(a)*r]},10,3)})},police(i){i.head(t=>{t.paint("#1d2742",.3),t.lathe([[.25,.12],[.255,.19],[.32,.29],[.3,.32],[0,.34]],{seg:22}),t.paint("#111",.9).sheet((e,n)=>{let s=(e-.5)*1.7,a=.25+n*.11;return[Math.sin(s)*a,.13-n*.05,Math.cos(s)*a]},8,3),t.paint("#e8b53a",1).ball(.036,0,.23,.27,1,1.2,.3,8)}),i.meta.tall=.08},captain(i){i.head(t=>{t.paint(ai,.3),t.lathe([[.25,.12],[.255,.18],[.32,.27],[.3,.3],[0,.32]],{seg:22,tint:e=>e<.185?te("#1a1f33"):te(ai)}),t.paint("#111",.9).sheet((e,n)=>{let s=(e-.5)*1.7,a=.25+n*.11;return[Math.sin(s)*a,.13-n*.05,Math.cos(s)*a]},8,3),t.paint("#e8b53a",1).ball(.034,0,.215,.275,1,1,.3,8)}),i.meta.tall=.06},bellhop(i,t="#7c1522"){i.head(e=>{e.at(.045,.215,.02,.05,0,-.16,n=>{n.paint(t,.3).lathe([[.17,0],[.175,.03],[.165,.12],[.155,.135],[0,.14]],{seg:22}),n.paint(Wi,.9).at(0,.02,0,ht/2,0,0,s=>s.torus(.172,.011,24,5)),n.ball(.02,0,.145,0)}),e.paint("#1a1212",.4).tube([[-.13,.2,.03],[-.255,-.02,.05],[-.14,-.22,.09],[0,-.262,.09]],.007,4),e.tube([[.21,.18,.03],[.258,-.02,.05],[.14,-.22,.09],[0,-.262,.09]],.007,4)}),i.meta.tall=.08},pilgrim(i){i.head(t=>{t.paint("#1c1a1e",.3),t.lathe([[.36,.13],[.36,.145],[.22,.155],[.16,.42],[0,.42]],{seg:22}),t.paint("#e8b53a",.9).box(.09,.07,.02,0,.2,.215,.01)}),i.meta.tall=.16},crownpaper(i){Ri.crown(i,"#e07a2a")},santahat(i){Ri.night(i,"#c8202a")},tinfoil(i){i.head(t=>{t.paint("#c9ced2",1).lathe([[.27,.08],[.25,.18],[.13,.33],[.05,.42],[0,.47]],{seg:11,smooth:2,tint:(e,n)=>At("#c9ced2",.75+.3*Math.abs(Math.sin(n*5+e*30)))})}),i.meta.tall=.2},flower(i,t="#e8557a"){i.head(e=>{for(let n=0;n<6;n++){let s=n/6*Xi;e.paint(t,.2).ball(.034,.19+Math.cos(s)*.042,.17+Math.sin(s)*.042,.1,1,1,.5,8)}e.paint("#ffd23a",.2).ball(.024,.19,.17,.115)})},bow(i,t="#e8557a"){i.head(e=>{e.paint(t,.4);for(let n of[-1,1])e.at(.06,.25,.03,0,0,n*.3,s=>s.ball(.075,n*.07,0,0,1,.75,.45,10));e.ball(.032,.06,.25,.04)}),i.meta.tall=.05},hood(i,t="#2a2630"){i.shell(t,e=>e<.75?.9:2.5,{r:.31,puff:.06,g:.08}),i.head(e=>e.paint(t,.08).at(0,.26,-.12,-.9,0,0,n=>n.lathe([[.15,0],[.05,.11],[0,.17]],{seg:14}))),i.meta.tall=.08}};function yl(i,t,e=ai,n){i.patch(.5,.855,s=>.04+.42*s,e,.004),n&&i.patch(.5,.845,s=>s>.9?.13:.1-.05*s,n,.012,.5,0,4,8),i.paint(At(t,.82),.25);for(let s of[-1,1])i.sheet((a,r)=>{let o=.5+.34*r,l=s*(.05+.42*r+a*.2*Math.sin(Math.min(1,r*1.15)*ht)),h=i.R(o)+.013;return[h*Math.sin(l),o,h*Math.cos(l)*i.sz+.006]},3,8)}var us=(i,t,e,n,s=.02)=>[[t*.94,i],[t,i+.012],[(t+n)/2+s,(i+e)/2],[n,e]],on={tee(i,t="#5a7d9a"){i.top=t,i.sleeve=.45},shirt(i,t="#dfe6ea"){i.top=t,i.patch(.34,.85,.045,At(t,.88),.008);for(let e=0;e<4;e++)i.paint("#fff",.5).ball(.009,0,.45+e*.1,i.R(.45+e*.1)*i.sz+.018,1,1,.5,6);Ka(i,t)},polo(i,t="#d86a5a"){i.top=t,i.sleeve=.45,Ka(i,At(t,1.15))},hawaii(i,t="#e0705a"){i.top=t,i.sleeve=.5,i.legs="#d8c79a",rx(i,t),Ka(i,t)},suit(i,t="#2f3644"){i.top=t,i.legs=t,i.suit=t},tux(i){i.top="#17151a",i.legs="#17151a",yl(i,"#17151a",ai),id(i,"#17151a"),i.done=!0},tie(i,t="#a32a2a"){i.tie=t},bowtie(i,t="#a32a2a"){id(i,t)},dress(i,t="#b5456a"){i.top=t,i.sleeve=.3,i.legs=i.skin,i.legR=.055,i.part(0).paint(t,.25).lathe(us(.17,.31*i.spec.w,.56,i.R(.56)+.004,.012),{seg:22,sz:.88,tint:(e,n)=>At(t,.9+.1*Math.sin(n*11))})},maxi(i,t="#5d4a8a"){i.top=t,i.sleeve=.3,i.legs=i.skin,i.part(0).paint(t,.25).lathe(us(.05,.33*i.spec.w,.56,i.R(.56)+.004,0),{seg:22,sz:.88,tint:(e,n)=>At(t,.88+.12*Math.sin(n*13))})},skirt(i,t="#444a5a"){i.legs=i.skin,i.legR=.055,i.part(0).paint(t,.2).lathe(us(.2,.26*i.spec.w,.5,i.R(.5)+.008,.012),{seg:20,sz:.88})},bride(i){on.maxi(i,"#fbf7f0"),i.sleeve=1,i.done=!0},ballgown(i,t="#d46a9a"){i.top=t,i.sleeve=0,i.legs=i.skin,i.part(0).paint(t,.5).lathe([[.4,.04],[.43,.06],[.37,.3],[.22,.5],[i.R(.56)+.004,.57]],{seg:24,tint:(e,n)=>At(t,.88+.12*Math.sin(n*9))})},gown(i){i.top="#cfe2e4",i.sleeve=.55,i.legs=i.skin,i.shoes=i.skin,i.legR=.055,i.part(0).paint("#cfe2e4",.1).lathe(us(.17,.27*i.spec.w,.58,i.R(.58)+.006,.02),{seg:20,sz:.88,a0:-2.5,a1:2.5}),i.paint("#8fb4ba",.1);for(let t=0;t<34;t++){let e=t*2.4%4.6-2.3,n=.24+t/34*.52,s=(n<.5?.27*i.spec.w-(n-.17)*.12:i.R(n))+.012;i.ball(.011,Math.sin(e)*s,n,Math.cos(e)*s*.88,1,1,1,5)}i.done=!0},robe(i,t="#8a4a5a"){i.top=t,i.legs=i.skin,i.shoes="#d8a8a0",i.part(0).paint(t,.08).lathe(us(.12,.27*i.spec.w,.55,i.R(.55)+.008,.02),{seg:20,sz:.88}),i.patch(.52,.86,e=>.02+.4*e,i.skin,.005),i.paint(At(t,1.25),.1);for(let e of[-1,1])i.sheet((n,s)=>{let a=.5+.36*s,r=e*(.02+.4*s+(n-.3)*.22),o=i.R(a)+.014;return[o*Math.sin(r),a,o*Math.cos(r)*i.sz+.006]},3,8);i.paint(At(t,.75),.1).at(0,.52,0,ht/2,0,0,[1,.88,1],e=>e.torus(i.R(.52)+.012,.02,24,6)),i.done=!0},pajama(i,t="#8fa8d0"){i.top=t,i.legs=t,i.shoes="#d8c8b8",i.stripe=At(t,1.2),i.patch(.32,.85,.05,At(t,1.18),.008);for(let e=0;e<4;e++)i.paint("#fff",.5).ball(.012,0,.42+e*.11,i.R(.42+e*.11)*i.sz+.018,1,1,.5,6);Ka(i,At(t,1.18))},hoodie(i,t="#5a5a62"){i.top=t,i.part(0).paint(At(t,.85),.08).at(0,.84,-.03,ht/2-.15,0,0,e=>e.torus(.14,.055,20,8)),i.patch(.38,.5,e=>.6-.15*e,At(t,.88),.014),i.paint(ai,.2);for(let e of[-1,1])i.limb([e*.045,.79,i.R(.78)*i.sz+.03],[e*.05,.66,i.R(.66)*i.sz+.02],.007)},sweater(i,t="#a8483a"){i.top=t,i.part(0).paint(At(t,.85),.05).at(0,.845,0,ht/2,0,0,e=>e.torus(.1,.03,18,7)),i.paint(At(t,.85),.05).at(0,.31,0,ht/2,0,0,[1,i.sz+.02,1],e=>e.torus(i.R(.31)+.004,.024,24,6))},uglysweater(i){on.sweater(i,"#1f6b3a"),i.paint(ai,.05);for(let t of[.42,.7])for(let e=0;e<18;e++){let n=e/18*Xi,s=i.R(t)+.004;i.ball(.014,Math.sin(n)*s,t+e%2*.022,Math.cos(n)*s*i.sz,1,1,.6,5)}i.patch(.48,.64,t=>.24*(1-t)*(.75+.25*Math.sin(t*19)),"#d83a30",.01),i.paint("#ffd23a").glow(.8).ball(.02,0,.65,i.R(.65)*i.sz+.012),i.glow(0)},cardigan(i,t="#8a9a6a"){i.top=t,i.patch(.3,.86,e=>.12+.16*e,i.inner||"#efe6d4",.004),i.paint(At(t,.8),.08);for(let e of[-1,1])i.patch(.3,.84,.035,At(t,.85),.012,.08,e*.24)},coat(i,t="#b0905a"){i.top=t,i.legs=i.legs||"#333",i.part(0).paint(t,.15).lathe(us(.16,.26*i.spec.w,.55,i.R(.55)+.012,.012),{seg:20,sz:.9}),i.paint(At(t,.7),.4).at(0,.52,0,ht/2,0,0,[1,.88,1],e=>e.torus(i.R(.52)+.014,.018,24,6));for(let e of[-1,1])for(let n=0;n<3;n++)i.paint(At(t,.5),.7).ball(.015,e*.055,.6+n*.075,i.R(.6+n*.075)*i.sz+.014,1,1,.5,7);yl(i,t,i.inner||"#d8d0c0")},labcoat(i){on.coat(i,"#eef0ee"),i.paint("#3a7bd5",.5).box(.05,.035,.01,.1,.68,i.R(.68)*i.sz-0,.005)},leather(i){i.top="#1d1a1a",i.legs="#2c3448",yl(i,"#1d1a1a","#e8e4dc"),i.gloss=.8},vest(i,t="#f07a1a"){i.top=i.top||"#4a5560",i.inner=i.top;let e=i.top;i.vest=t,i.patch(.33,.85,n=>0+.1*n,e,.02),i.paint("#f2f27a",.8).glow(.25);for(let n of[.42,.56])i.at(0,n,0,ht/2,0,0,[1,i.sz+.03,1],s=>s.torus(i.R(n)+.013,.017,26,5));i.glow(0)},scrubs(i,t="#4f9a94"){i.top=t,i.legs=t,i.shoes="#e8e8e8",i.sleeve=.45,i.patch(.7,.86,e=>.3*e,i.skin,.004)},overalls(i,t="#3e5a8a"){i.legs=t,i.top=i.top||"#c8503a",i.patch(.3,.68,.62,t,.014),i.part(0).paint(t,.15).at(0,0,0,e=>e.lathe([[0,.255],[i.R(.3)+.012,.27],[i.R(.38)+.014,.38],[i.R(.48)+.012,.48]],{seg:20,sz:i.sz+.02}));for(let e of[-1,1])i.paint(t,.15),i.tube([[e*.1,.67,i.R(.67)*i.sz+.012],[e*.12,.8,i.R(.8)*i.sz+.03],[e*.11,.86,0]],.022,6),i.paint(Wi,.9).ball(.017,e*.1,.665,i.R(.665)*i.sz+.026,1,1,.5,8)},apron(i,t="#e8e0d0"){i.apron=t,i.patch(.28,.72,e=>.75-.3*e,t,.018),i.paint(t,.1).sheet((e,n)=>{let s=(e-.5)*1.5,a=.3-n*.14,r=i.R(.32)+.02+n*.02;return[Math.sin(s)*r,a,Math.cos(s)*r*i.sz+.01]},8,3)},tank(i,t="#e8e4da"){i.top=t,i.sleeve=0,i.patch(.76,.86,e=>.2+.55*e,i.skin,.004)},jersey(i,t="#2a5ab0"){i.top=t,i.sleeve=.5,i.part(0).paint(ai,.2),lx(i,i.pick(["7","23","00","69","4","88"]))},swim(i,t="#e0457a"){i.spec.body==="m"?(i.top=i.skin,i.sleeve=0,i.shorts=t):(i.top=t,i.sleeve=0,i.legs=i.skin,i.patch(.72,.86,e=>.3+.7*e,i.skin,.004)),i.legs=i.skin,i.shoes=i.skin,i.legR=.06},shorts(i,t="#c8b48a"){i.shorts=t,i.legs=i.skin},towel(i,t="#f2e6d8"){i.top=i.skin,i.sleeve=0,i.legs=i.skin,i.shoes=i.skin;let e=i.spec.body==="f"?.76:.5;i.part(0).paint(t,.05).lathe([[.25*i.spec.w,.2],[.26*i.spec.w,.21],[i.R(.45)+.02,.44],[i.R(e)+.016,e],[i.R(e)+.03,e+.012],[i.R(e)+.004,e+.02]],{seg:20,sz:.9})},nude(i){i.top=i.skin,i.sleeve=0,i.legs=i.skin,i.shoes=i.skin,i.part(0).paint("#111",.1).box(.24,.09,.02,0,.36,i.R(.36)*i.sz+.012,.004)},gi(i,t="#f2efe6"){i.top=t,i.legs=t,i.shoes=i.skin,i.patch(.52,.86,e=>.02+.34*e,i.skin,.004),ax(i,t),i.paint("#161414",.2).at(0,.48,0,ht/2,0,0,[1,i.sz+.04,1],e=>e.torus(i.R(.48)+.01,.022,24,6)),i.box(.035,.12,.015,.03,.42,i.R(.44)*i.sz+.03,.005)},toga(i){i.top="#f4ecdc",i.sleeve=0,i.legs=i.skin,i.shoes="#8a6238",i.part(0).paint("#f4ecdc",.08).lathe(us(.1,.29,.6,i.R(.6)+.01,.01),{seg:24,sz:.88,tint:(t,e)=>At("#f4ecdc",.86+.14*Math.sin(e*9+t*8))}),i.paint("#8a2432",.1).tube([[-.16,.84,.03],[.02,.68,i.R(.68)*i.sz+.02],[.2,.5,.08]],.026,6)},armor(i){let t="#a9b2ba";i.top=t,i.legs="#8a939b",i.shoes="#7a838b",i.hands="#8a939b",i.gloss=1,i.part(0).paint(t,1);for(let e of[-1,1])i.ball(.095,e*.215,.79,0,1,.85,1,12);i.at(0,.45,0,ht/2,0,0,[1,i.sz+.02,1],e=>e.torus(i.R(.45)+.006,.016,24,6)),i.shell(t,e=>e<.62?.95:2.3,{r:.292,g:1}),i.head(e=>{e.paint(t,1).tube([[0,.3,.05],[0,.32,-.12],[0,.2,-.26]],.02,6),e.paint("#b5202a",.2).tube([[0,.32,0],[0,.44,-.1],[0,.32,-.32]],.05,7,n=>.5+Math.sin(n*ht)*.7)}),i.meta.tall=.18},nun(i){i.top="#1c1a20",on.maxi(i,"#1c1a20"),i.sleeve=1,i.shell("#1c1a20",t=>t<.8?.72:2.5,{r:.295,puff:.05,g:.1}),i.head(t=>{t.paint("#f6f2ea",.1).at(0,.05,0,.2,0,0,e=>e.torus(.262,.028,26,6)),t.sheet((e,n)=>{let s=(e-.5)*2.4,a=.2+n*.1;return[Math.sin(s)*a,-.21-n*.09,Math.cos(s)*a]},10,3)}),i.part(0).paint(Wi,.9).box(.018,.11,.012,0,.6,i.R(.6)*i.sz+.02,.004).box(.065,.018,.012,0,.625,i.R(.62)*i.sz+.02,.004),i.noHair=!0,i.done=!0},priest(i){i.top="#1a181c",i.legs="#1a181c",i.part(0).paint("#fbf8f0",.2).at(0,.855,0,ht/2,0,0,t=>t.torus(.082,.022,18,6)),i.patch(.3,.84,.02,"#2c292e",.008)},pope(i){on.maxi(i,"#f7f2e6"),i.sleeve=1,i.patch(.2,.84,.12,"#d9a441",.03),i.head(t=>{t.paint("#f7f2e6",.2).lathe([[.21,.13],[.23,.25],[.16,.45],[0,.6]],{seg:20,sz:.55}),t.paint(Wi,.8).box(.03,.34,.02,0,.34,.12,.005),t.box(.26,.03,.02,0,.17,.125,.005)}),i.meta.tall=.34,i.done=!0},santa(i){i.top="#c8202a",i.legs="#c8202a",i.shoes="#1a1614",i.hands="#1a1614",i.part(0).paint(ai,.05).at(0,.3,0,ht/2,0,0,[1,.94,1],t=>t.torus(i.R(.3)+.01,.035,24,7)),i.patch(.3,.86,.09,ai,.018,.05),i.paint("#1a1614",.7).at(0,.5,0,ht/2,0,0,[1,.94,1],t=>t.torus(i.R(.5)+.004,.03,26,7)),i.paint(Wi,1).box(.1,.08,.02,0,.5,i.R(.5)*i.sz+.035,.01),Ri.santahat(i),i.hairC="#f6f2ea",Js.bigbeard(i,"#f6f2ea"),i.done=!0},elf(i){i.top="#2a8a4a",i.legs="#d8c8a0",i.shoes="#c8202a",Ri.night(i,"#2a8a4a"),i.patch(.72,.86,t=>.9,"#c8202a",.014),i.head(t=>{t.paint(i.skin,.3);for(let e of[-1,1])t.at(e*.25,0,0,0,0,-e*.9,n=>n.lathe([[.045,0],[0,.14]],{seg:8,sz:.5}))})},hotdog(i){i.top="#d9a05a",i.legs="#d8402a",i.sleeve=1,i.sleeveC="#d8402a",i.part(0);for(let t of[-1,1])i.paint("#e0aa62",.2).at(t*.17,.8,-.03,0,0,0,e=>e.ball(.2,0,0,0,.72,2.9,.95,16));i.paint("#b8432a",.6).at(0,.86,-.12,0,0,0,t=>t.ball(.17,0,0,0,1,3.9,.9,16)),i.paint("#f4c92a",.6).tube([[.06,1.36,.06],[-.08,1.44,.02],[.05,1.5,-.03]],.024,6),i.paint("#f4c92a",.6).tube([[.07,.36,i.R(.4)*i.sz+0],[-.08,.46,i.R(.46)*i.sz+.02],[.08,.56,i.R(.56)*i.sz+.02],[-.07,.66,i.R(.66)*i.sz+.02],[.06,.78,i.R(.78)*i.sz+.03]],.024,6),i.noHair=!0,i.meta.tall=.2,i.done=!0},banana(i){i.top="#f2cf3a",i.legs="#f2cf3a",i.part(0).paint("#f2cf3a",.4).tube([[0,.2,.02],[0,.6,-.08],[.02,1.1,-.14],[.1,1.5,-.06],[.17,1.62,.02]],.29,14,t=>.75+.35*Math.sin(t*ht)-(t>.78?(t-.78)*3.2:0)),i.paint("#6a4a20",.3).ball(.05,.18,1.65,.03,1,1.3,1,8),i.noHair=!0,i.meta.tall=.3,i.done=!0},chicken(i){i.top="#f6f0e2",i.legs="#f0902a",i.shoes="#f0902a",i.sleeveC="#f6f0e2",i.hands="#f6f0e2",i.shell("#f6f0e2",t=>t<.7?.95:2.5,{r:.31,puff:.06,g:.05}),i.head(t=>{t.paint("#d8302a",.3);for(let e=0;e<3;e++)t.ball(.07-e*.008,0,.32-e*.02,.05-e*.09,.5,1.2,1,8);t.paint("#f0a02a",.5).at(0,.17,.26,1.3,0,0,e=>e.lathe([[.07,0],[0,.13]],{seg:8,sx:1.2}))}),i.noHair=!0,i.meta.tall=.14},bear(i,t="#8a5a34"){i.top=t,i.legs=t,i.shoes=At(t,.8),i.hands=At(t,.8),i.shell(t,e=>e<.7?.9:2.6,{r:.315,puff:.05,g:.05}),i.head(e=>{for(let n of[-1,1])e.paint(t,.05).ball(.09,n*.21,.24,0,1,1,.6,12),e.paint("#e0b48a",.05).ball(.055,n*.21,.235,.035,1,1,.5,10)}),i.patch(.36,.72,e=>.55*Math.sin(e*ht)**.5,"#e0b48a",.012,.05),i.noHair=!0,i.meta.tall=.08},diver(i){i.top="#20242c",i.legs="#20242c",i.shoes="#f0c02a",i.hands="#20242c",i.sleeve=1,i.stripeC="#f0c02a",i.part(0).paint("#f0c02a",.5).at(0,.6,-.24,0,0,0,t=>t.limb([-0,-.15,0],[0,.17,0],.085)),i.shell("#20242c",t=>t<.75?.9:2.5,{r:.268,g:.6}),i.head(t=>{t.paint("#f0c02a",.6).at(0,.03,.215,0,0,0,e=>e.box(.33,.16,.08,0,0,0,.05)),t.paint("#9fd6e8",1).box(.28,.11,.02,0,.03,.262,.03),t.paint("#111",.4).ball(.05,0,-.11,.25,1.4,.8,.8,10),t.tube([[.03,-.11,.28],[.22,-.18,.2],[.25,-.25,-.1],[.06,-.35,-.24]],.016,6)}),i.noHair=!0,i.meta.noMouth=!0,i.meta.noEyes=!0},astro(i){i.top="#eef0f0",i.legs="#eef0f0",i.shoes="#c8ccd0",i.hands="#c8ccd0",i.fat=1.25,i.part(0).paint("#eef0f0",.2).box(.34,.4,.16,0,.62,-.22,.04),i.paint("#c33",.5).box(.05,.03,.02,-.06,.62,i.R(.62)*i.sz+.045,.005),i.paint("#36c",.5).box(.05,.03,.02,.05,.62,i.R(.62)*i.sz+.045,.005),i.head(t=>{t.paint("#eef0f0",.4).at(0,.02,0,0,0,0,e=>e.torus(.31,.045,28,8)),t.lathe([[0,0],[.001,0]],{seg:4})}),i.shell("#f2f4f4",t=>t<1?.62:2.6,{r:.35,g:.7}),i.part(0).paint("#d0d4d8",.6).at(0,.86,0,ht/2,0,0,t=>t.torus(.2,.04,24,7)),i.noHair=!0,i.meta.tall=.1},hazmat(i){let t="#f0c81e";i.top=t,i.legs=t,i.shoes="#222",i.hands="#222",i.shell(t,e=>e<.72?.8:2.6,{r:.32,puff:.05,g:.5}),i.head(e=>{e.paint("#222",.5).at(0,0,.12,0,0,0,n=>n.torus(.2,.024,24,6)),e.at(0,-.12,.27,ht/2,0,0,n=>n.cyl(.06,.05,0,0,0,.05,14))}),i.noHair=!0,i.meta.tall=.08,i.meta.noMouth=!0},mummy(i){let t="#d8cba6";i.top=t,i.legs=t,i.shoes=t,i.hands=t,i.wrap=t,i.noHair=!0,i.skin="#8a7a52",i.part(0).paint("#b8a87c",.05);for(let e=0;e<6;e++)i.at(0,.34+e*.09,0,ht/2+(e%2?.12:-.12),0,0,[1,i.sz,1],n=>n.torus(i.R(.34+e*.09)+.001,.012,22,5));i.head(e=>{for(let n=0;n<8;n++){let s=-.2+n*.062;if(Math.abs(s-.02)<.05)continue;let a=Math.sqrt(Math.max(.001,.066-s*s));e.paint(n%2?t:"#c4b58c",.05).at(0,s,0,ht/2+(n%2?.1:-.1),0,0,r=>r.torus(a,.034,24,6))}e.ball(.12,0,.17,0,1.2,.8,1.1,10)}),i.meta.noMouth=!0},sheet(i){i.part(0).paint("#f2efe8",.05).lathe([[.34,.04],[.33,.06],[.28,.5],[.275,.85],[.3,1.1],[.25,1.28],[.12,1.38],[0,1.395]],{seg:28,sz:.95,tint:(t,e)=>At("#f2efe8",(.82+.18*Math.min(1,t))*(t<.7?.92+.08*Math.sin(e*8):1))}),i.top="#f2efe8",i.sheeted=!0,i.noHair=!0,i.meta.noMouth=!0,i.done=!0},uniform(i,t="#7c1522"){i.top=t,i.legs=At(t,.45),i.shoes="#161212",i.hands="#f4efe6",i.part(0).paint(Wi,.95);for(let e of[-1,1]){for(let n=0;n<5;n++)i.ball(.0155,e*(.05+n*.012),.46+n*.085,i.R(.46+n*.085)*i.sz*.98+.008,1,1,.6,8);i.box(.1,.02,.11,e*.17,.825,0,.008)}i.at(0,.85,0,ht/2,0,0,e=>e.torus(.085,.014,18,6)),i.at(0,.4,0,ht/2,0,0,[1,i.sz,1],e=>e.torus(i.R(.4)+.004,.012,24,5)),i.done=!0},cop(i){i.top="#2a3a5e",i.legs="#1c2640",i.shoes="#111",i.part(0).paint("#e8b53a",1).ball(.03,-.09,.7,i.R(.7)*i.sz-0,1,1.2,.4,8),i.paint("#111",.7).at(0,.38,0,ht/2,0,0,[1,i.sz,1],t=>t.torus(i.R(.38)+.004,.026,24,6)),Ka(i,"#2a3a5e"),i.tie="#111"},sash(i,t="#e8b0c8"){i.part(0).paint(t,.5).tube([[-.17,.82,.05],[0,.65,i.R(.65)*i.sz+.018],[.18,.42,.1]],.034,6)},cape(i,t="#b5202a"){i.part(0).paint(t,.2).sheet((e,n)=>{let s=ht*.62+e*ht*.76,a=.17+n*.2;return[Math.sin(s)*a,.84-n*.74,Math.cos(s)*a-.04]},12,8,(e,n)=>At(t,.85+.15*Math.sin(e*30)))},boa(i,t="#e8559a"){i.part(0).paint(t,.05);for(let e=0;e<26;e++){let n=e/25,s=-2.4+n*4.8;i.ball(.055,Math.sin(s)*.17,.83-(n<.12?(.12-n)*3:n>.88?(n-.88)*3:0),Math.cos(s)*.15+.03,1,1,1,6)}},scarf(i,t="#c8402a"){i.part(0).paint(t,.05).at(0,.85,0,ht/2,0,0,e=>e.torus(.115,.05,20,7)),i.box(.09,.3,.035,.09,.68,i.R(.68)*i.sz+.02,.012)},lei(i){i.part(0);for(let t=0;t<16;t++){let e=t/16*Xi;i.paint(["#e8557a","#ffd23a","#fff","#e87a2a"][t%4],.1).ball(.036,Math.sin(e)*.15,.82-.09*Math.cos(e)*(Math.cos(e)>0?1:.2),Math.cos(e)*.15+.03,1,1,.7,7)}},medal(i){i.part(0).paint("#36c",.2);for(let t of[-1,1])i.tube([[t*.08,.84,.08],[0,.6,i.R(.6)*i.sz+.012]],.012,5);i.paint("#e8b53a",1).at(0,.565,i.R(.565)*i.sz+.012,ht/2,0,0,t=>t.cyl(.05,.016,0,-.008,0,.05,16))},name(i){i.part(0).paint("#fff",.3).box(.11,.07,.012,.075,.66,i.R(.66)*i.sz+.004,.006),i.paint("#c33",.3).box(.11,.022,.014,.075,.686,i.R(.66)*i.sz+.004,.004)},pearls(i){i.part(0).paint("#f8f2ea",1);for(let t=0;t<13;t++){let e=-1.3+t*.217;i.ball(.0165,Math.sin(e)*.115,.84-.045*Math.cos(e),Math.cos(e)*.12+.02,1,1,1,7)}},chain(i){i.part(0).paint("#e8b53a",1);for(let t of[-1,1])i.tube([[t*.09,.84,.05],[t*.05,.72,i.R(.72)*i.sz+.012],[0,.66,i.R(.66)*i.sz+.014]],.013,5);i.ball(.034,0,.64,i.R(.64)*i.sz+.016,1,1,.4,10)},heels(i,t="#c22340"){i.shoes=t,i.heels=!0},boots(i,t="#5a3a20"){i.shoes=t,i.boots=t},poncho(i,t="#b85a3a"){i.part(0).lathe([[.36,.42],[.35,.44],[.24,.66],[.12,.82],[.08,.86]],{seg:24,sz:.85,tint:(e,n)=>{let s=Math.floor((e-.4)*22);return s%4===0?te("#e8c86a"):s%4===2?te("#3a8a8a"):te(t)}})},mime(i){i.top="#f4f0e8",i.legs="#1a1a1e",i.shoes="#1a1a1e",i.hands="#f8f6f0",i.part(0).paint("#1a1a1e",.15);for(let t=0;t<6;t++){let e=.38+t*.077;i.at(0,e,0,ht/2,0,0,[1,i.sz,1],n=>n.torus(i.R(e)-.006,.018,24,5))}for(let t of[-1,1])i.tube([[t*.1,.4,i.R(.4)*i.sz+.012],[t*.12,.8,i.R(.8)*i.sz+.02]],.016,5);i.skin="#f8f4ec",i.spec.tok.some(t=>t[0]==="beret")||Ri.beret(i,"#1a1a1e"),i.head(t=>{t.paint("#1a1a1e",.2);for(let e of[-1,1])t.at(e*.088,.015,i.hz(.088,.015)-.006,n=>n.ball(.02,0,0,0,.6,3.6,.3,8))}),i.meta.lips="#c22340",i.hairC="#1a1616"},onesock(i){i.onesock=!0},oneshoe(i,t="#b8463a"){i.shoes=t,i.oneshoe=!0},cast(i){i.cast=!0},shorts2(i,t){on.shorts(i,t)}};function ax(i,t){i.paint(At(t,.9),.1);for(let e of[-1,1])i.sheet((n,s)=>{let a=.5+.35*s,r=e*(.02+.34*s+(n-.2)*.14),o=i.R(a)+.012;return[o*Math.sin(r),a,o*Math.cos(r)*i.sz+.006]},3,8)}function Ka(i,t){i.part(0).paint(At(t,1.08),.2);for(let e of[-1,1])i.at(e*.055,.825,.105*(i.sz/.82),.5,e*.4,e*.5,n=>n.box(.085,.05,.02,0,0,0,.008))}function id(i,t){i.part(0).paint(t,.5);for(let e of[-1,1])i.at(e*.045,.815,.145,0,0,0,n=>n.ball(.05,0,0,0,1,.7,.45,10));i.ball(.02,0,.815,.16)}function rx(i,t){i.part(0);for(let e=0;e<20;e++){let n=e*2.4,s=.34+e/20*.44,a=i.R(s)+.002;i.paint(["#ffe066","#fff","#7ac0a0"][e%3],.1),i.ball(.03,Math.sin(n)*a,s,Math.cos(n)*a*i.sz,1,1,.5,6)}}var ox={0:"abcdef",1:"bc",2:"abged",3:"abgcd",4:"fgbc",5:"afgcd",6:"afgedc",7:"abc",8:"abcdefg",9:"abfgcd"};function lx(i,t){let e=t.length;[...t].forEach((n,s)=>{let a=(s-(e-1)/2)*.115,r=.57,o=i.R(.57)*i.sz+.014,l=.035,h=.05,c={a:[0,h*2,1],g:[0,0,1],d:[0,-h*2,1],b:[l,h,0],c:[l,-h,0],f:[-l,h,0],e:[-l,-h,0]};for(let f of ox[n]){let[d,p,u]=c[f];i.box(u?.085:.022,u?.022:.105,.012,a+d,r+p,o-Math.abs(a+d)*.25,.004,1)}})}var Ai=[-1.25,0,.12],Ke=[-.95,0,0],ja=[-.12,0,.12],hx=[-2.6,0,.25],Qa={phone(i){i.hand(Ai,t=>{t.paint("#1a1a20",.8).box(.09,.17,.018,0,.07,0,.012),t.paint("#bfe0ff").glow(.8).box(.076,.145,.004,0,.07,-.011,.004),t.glow(0)})},selfie(i){i.hand([-1.7,0,.3],t=>{t.paint("#333",.5).tube([[0,0,0],[.1,.2,.45]],.011,6),t.at(.11,.26,.47,.35,.2,0,e=>{e.paint("#1a1a20",.8).box(.1,.18,.02,0,0,0,.012),e.paint("#fff").glow(1).box(.085,.155,.004,0,0,-.012,.004),e.glow(0)})})},cane(i){i.hand([-.35,0,.1],t=>{t.paint("#5a3418",.5).tube([[0,-.46,0],[0,.03,0]],.016,6),t.tube([[0,.02,0],[0,.08,.01],[0,.08,-.07],[0,.03,-.08]],.018,6)})},balloon(i,t="#e0352f"){i.hand(Ai,e=>{e.paint("#ddd",.2).tube([[0,0,0],[.05,.45,0],[.02,.75,0]],.004,4)}),i.part(11).paint(t,.9).ball(.19,.3,1.62,.28,1,1.18,1,16),i.meta.balloon=!0,i.meta.tall=.4},drink(i,t="#e8b03a"){i.hand(Ke,e=>{e.paint("#dfeef2",.9).cyl(.035,.1,0,0,.03,.05,12),e.paint(t,.8).cyl(.037,.075,0,.012,.03,.048,12),e.paint("#e33",.3).tube([[0,.05,.03],[.04,.17,.02]],.005,4)})},martini(i){i.hand(Ke,t=>{t.paint("#e6f2f4",1).cyl(.035,.008,0,-.06,.03).cyl(.006,.09,0,-.055,.03),t.at(0,.03,.03,e=>e.lathe([[0,0],[.075,.075]],{seg:14})),t.paint("#7a9a3a",.6).ball(.017,.01,.09,.03)})},beer(i){i.hand(Ke,t=>{t.paint("#5a3410",.9).cyl(.035,.11,0,-.02,.03).cyl(.034,.05,0,.09,.03,.014).cyl(.014,.05,0,.14,.03),t.paint("#f2e6c8",.3).cyl(.0365,.05,0,.01,.03)})},can(i,t="#7adf2a"){i.hand(Ke,e=>{e.paint(t,.9).cyl(.034,.13,0,-.01,.03),e.paint("#ddd",1).cyl(.03,.008,0,.12,.03),e.paint("#111",.5).box(.02,.06,.01,0,.055,.062,.003)})},mug(i,t="#f2ede2"){i.hand(Ke,e=>{e.paint(t,.6).cyl(.045,.095,0,0,.03),e.at(.055,.045,.03,n=>n.torus(.028,.009,14,5)),e.paint("#3a2010",.6).cyl(.038,.004,0,.092,.03)})},wine(i){i.hand(Ke,t=>{t.paint("#e6f2f4",1).cyl(.035,.008,0,-.07,.03).cyl(.006,.08,0,-.065,.03),t.paint("#7a1228",.95).ball(.042,0,.05,.03,1,1.15,1,12)})},golf(i){i.hand([-.3,0,.25],t=>{t.paint(rn,.9).tube([[0,.06,0],[.08,-.42,.06]],.009,5),t.box(.08,.03,.03,.105,-.43,.07,.01)})},briefcase(i,t="#5a3a20"){i.hand(ja,e=>{e.paint(t,.4).box(.27,.2,.08,0,-.15,0,.018),e.paint(Wi,.9).box(.03,.02,.09,-.07,-.09,0,.004).box(.03,.02,.09,.07,-.09,0,.004),e.paint("#2a1a10",.4).at(0,-.045,0,n=>n.torus(.04,.01,12,5,ht))})},purse(i,t="#a3283a"){i.hand(ja,e=>{e.paint(t,.6).box(.18,.13,.07,0,-.16,0,.03,3),e.at(0,-.1,0,n=>n.torus(.065,.008,14,5,ht)),e.paint(Wi,.9).ball(.014,0,-.12,.04)})},bag(i,t="#d8b06a"){i.hand(ja,e=>{e.paint(t,.1).box(.2,.25,.1,0,-.17,0,.008),e.paint("#5a8a3a",.2).ball(.05,.05,-.02,0,1,1.4,1,8).ball(.045,-.04,-.03,.01,1,1.2,1,8)})},guitar(i){i.hand([-.75,0,-.2],t=>{}),i.part(0).at(.02,.5,i.R(.5)*i.sz+.07,0,0,.95,t=>{t.paint("#c07a34",.7).ball(.125,0,-.08,0,1,1,.36,16).ball(.095,0,.09,0,1,1,.36,14),t.paint("#1a1210",.3).ball(.036,0,0,.034,1,1,.2,10),t.paint("#4a2a14",.5).box(.036,.4,.026,0,.34,.02,.006),t.box(.055,.09,.022,0,.57,.015,.008)}),i.pose.armL=[-.9,0,.2]},umbrella(i,t="#2a4a8a"){i.hand(hx,e=>{e.paint("#ccc",.8).tube([[0,-.1,0],[0,.5,0]],.009,5),e.paint(t,.4).at(0,.36,0,n=>{n.lathe([[.36,0],[.3,.09],[.17,.16],[0,.185]],{seg:16}),n.paint(At(t,.6),.2).lathe([[0,.17],[.17,.148],[.355,-.003]],{seg:16})})}),i.meta.tall=.55},bouquet(i){i.hand(Ke,t=>{t.paint("#4a7a3a",.2).lathe([[.02,-.08],[.055,.05]],{seg:10});for(let e=0;e<9;e++){let n=e*2.4,s=.02+e*.006;t.paint(["#f4f0ea","#e8809a","#f2c84a"][e%3],.1).ball(.036,Math.cos(n)*s*1.3,.08+(9-e)*.006,Math.sin(n)*s*1.3+.01,1,1,1,7)}})},leash(i){i.hand([-.5,0,.1],t=>{t.paint("#c8202a",.4).tube([[0,0,.02],[.05,-.16,.12],[0,-.26,.2]],.011,5),t.at(0,.02,.02,e=>e.torus(.035,.01,12,5))})},remote(i){i.hand(Ke,t=>{t.paint("#22222a",.5).box(.05,.02,.17,0,.01,.06,.008),t.paint("#e33",.5).ball(.009,0,.022,.12)})},rod(i){i.hand([-1,0,.1],t=>{t.paint("#3a2a1a",.5).tube([[0,-.1,-.05],[.02,.3,.2],[.05,.62,.45]],.012,5,e=>1.2-e*.8),t.paint("#fff",.2).tube([[.05,.62,.45],[.06,.1,.5]],.003,3),t.paint("#e33",.7).ball(.026,.06,.08,.5)}),i.meta.tall=.15},bowling(i,t="#1d3a8a"){i.hand(Ke,e=>{e.paint(t,1).ball(.115,0,.05,.05,1,1,1,18),e.paint("#0a0a14",.2).ball(.014,-.02,.155,.08).ball(.014,.025,.155,.08).ball(.014,0,.15,.115)})},barbell(i){i.hand([-2.75,0,0],t=>{}),i.pose.armL=[-2.75,0,0],i.part(11).paint(rn,1).at(0,1.34,.12,0,0,ht/2,t=>t.cyl(.016,1,0,-.5,0,.016,8));for(let t of[-1,1])for(let[e,n]of[[.36,.17],[.42,.13]])i.paint("#22222a",.4).at(t*e,1.34,.12,0,0,ht/2,s=>s.cyl(n,.05,0,-.025,0,n,20));i.meta.tall=.2},dumbbell(i){i.hand(Ke,t=>{t.paint(rn,1).at(0,0,.02,0,0,ht/2,e=>e.cyl(.013,.2,0,-.1,0));for(let e of[-1,1])t.paint("#22222a",.4).at(e*.1,0,.02,0,0,ht/2,n=>n.cyl(.055,.05,0,-.025,0,.055,12))})},cat(i,t="#d88a3a"){i.hand([-.95,0,-.35],e=>{}),i.pose.armL=[-.95,0,.35],i.part(0),yc(i,0,.5,i.R(.5)*i.sz+.09,t,1)},cats(i){Qa.cat(i),i.head(t=>yc(t,.02,.2,-.02,"#2a2624",.85)),i.part(4),yc(i,-.3,0,.12,"#e8e0d4",.9),i.part(0),i.meta.tall=.25},goose(i){i.part(11),cx(i),i.meta.goose=!0},duck(i){i.hand(Ke,t=>{t.paint("#f7cf2e",.7).ball(.065,0,.04,.04,1,.8,1.2,12).ball(.045,0,.11,.08,1,1,1,10),t.paint("#f0862a",.6).ball(.02,0,.105,.125,1.3,.5,1,8),t.paint("#111",1).ball(.007,.024,.122,.112).ball(.007,-.024,.122,.112)})},arrow(i){i.head(t=>{t.at(0,.1,-.02,0,0,.12,e=>{e.paint("#8a5a30",.3).at(0,0,0,0,0,ht/2,n=>n.cyl(.013,.86,0,-.43,0,.013,7)),e.paint(rn,.9).at(.43,0,0,0,0,-ht/2,n=>n.lathe([[.04,0],[0,.09]],{seg:6})),e.paint("#e33",.2);for(let n=0;n<3;n++)e.at(-.37,0,0,n*2.1,0,0,s=>s.box(.12,.055,.006,0,.028,0,.002))})})},knife(i){i.part(0).paint("#d8dde0",1).at(.05,.62,i.R(.62)*i.sz+.02,.2,0,0,t=>{t.box(.035,.012,.08,0,0,.02,.003),t.paint("#1a1614",.5).box(.034,.026,.13,0,0,.12,.01)})},axehead(i){i.head(t=>t.at(.1,.22,.02,0,0,-.5,e=>{e.paint("#8a5a30",.4).tube([[.02,.03,0],[.3,.2,.05]],.016,6),e.paint(rn,1).box(.05,.15,.03,0,.02,0,.006),e.paint("#b5202a",.7).box(.052,.05,.032,0,-.04,0,.006)})),i.meta.tall=.2},iv(i){i.hand([-.6,0,.25],t=>{t.paint(rn,.9).tube([[.02,-.42,.05],[.02,.78,.05]],.011,6);for(let e of[-1,1])t.tube([[.02,.76,.05],[.02+e*.08,.8,.05]],.009,5);t.paint("#cfe8f0",.8).box(.09,.14,.03,.1,.7,.05,.02),t.paint("#dff",.4).tube([[.1,.62,.05],[.08,.3,.12],[0,.02,.03]],.005,4)}),i.meta.tall=.1},floatie(i){i.part(0).at(0,.46,0,ht/2,0,0,t=>t.torus(.26*i.spec.w,.085,30,12,Xi,(e,n)=>Math.sin(e*5)>0?te("#ff8fb0"):te("#fff"))),i.paint("#ff8fb0",.8).tube([[0,.5,.3],[0,.72,.38],[0,.86,.36],[0,.88,.43]],.05,9),i.paint("#1a1a1a",.8).ball(.03,0,.87,.47,1,.7,1.2,8)},book(i,t="#2a5a4a"){i.hand(Ai,e=>{e.at(0,.05,.02,-.3,0,0,n=>{n.paint(t,.3).box(.2,.17,.035,0,0,0,.005),n.paint("#f2ead8",.1).box(.185,.155,.038,.004,0,0,.003)})})},clipboard(i){i.hand([-.9,0,-.2],t=>{t.at(-.03,.05,.03,-.35,0,0,e=>{e.paint("#8a5a34",.3).box(.17,.23,.012,0,0,0,.006),e.paint("#f6f2e8",.1).box(.145,.19,.014,0,-.01,.001,.003),e.paint(rn,.9).box(.07,.025,.02,0,.11,.003,.005)})})},cake(i){i.hand([-.95,0,-.35],t=>{}),i.pose.armL=[-.95,0,.35],i.part(0).at(0,.56,i.R(.56)*i.sz+.15,t=>{t.paint("#f4efe6",.6).cyl(.15,.012,0,-.012,0,.15,20),t.paint("#f7b8cc",.3).cyl(.12,.1,0,0,0,.12,20),t.paint("#fff",.3).at(0,.1,0,ht/2,0,0,e=>e.torus(.112,.016,22,6));for(let e=0;e<5;e++){let n=e/5*Xi;t.paint("#8fc8e8",.3).cyl(.008,.06,Math.cos(n)*.06,.1,Math.sin(n)*.06),t.paint("#ffc84a").glow(1).ball(.013,Math.cos(n)*.06,.175,Math.sin(n)*.06,1,1.6,1,6),t.glow(0)}})},firework(i){i.hand([-1.5,0,.3],t=>{t.paint("#e33",.4).cyl(.035,.17,0,-.04,.02),t.paint("#fff",.4).cyl(.036,.03,0,.03,.02),t.paint("#36c",.4).at(0,.13,.02,e=>e.lathe([[.045,0],[0,.075]],{seg:12})),t.paint("#ffb03a").glow(1).ball(.022,0,-.06,.02,1,1.4,1,7),t.glow(0)}),i.meta.spark=3},toaster(i){i.hand([-.95,0,-.35],t=>{}),i.pose.armL=[-.95,0,.35],i.part(0).at(0,.56,i.R(.56)*i.sz+.13,t=>{t.paint("#c9ced2",1).box(.25,.17,.15,0,0,0,.04,3),t.paint("#111",.3).box(.18,.01,.025,0,.083,.025,.003).box(.18,.01,.025,0,.083,-.025,.003),t.paint("#c08a4a",.1).box(.13,.1,.02,0,.12,.025,.02),t.paint("#111",.4).tube([[-.12,-.05,0],[-.22,-.2,.05],[-.18,-.4,.02],[-.26,-.55,.06]],.009,5)}),i.meta.spark=5},hairdryer(i){i.hand([-2.3,0,.35],t=>{t.paint("#e8557a",.7).at(0,.06,0,0,0,.3,e=>{e.box(.045,.12,.04,0,-.03,0,.012),e.at(-.02,.06,0,0,0,ht/2,n=>n.cyl(.05,.16,0,-.06,0,.036,14))})}),i.meta.spark=5},chainsaw(i){i.hand([-.95,0,0],t=>{t.paint("#f0662a",.5).box(.13,.12,.17,0,.02,.05,.03),t.paint("#ccc",.9).box(.012,.075,.42,0,.02,.33,.005),t.paint("#222",.4);for(let e=0;e<12;e++)t.box(.02,.014,.014,0,.064,.16+e*.033,.002,1)})},trophy(i){i.hand([-1.6,0,.3],t=>{t.paint("#e8b53a",1).at(0,0,.02,e=>e.lathe([[.06,-.06],[.05,-.03],[.014,0],[.014,.05],[.06,.09],[.075,.18],[.068,.18],[0,.1]],{seg:16}));for(let e of[-1,1])t.at(e*.075,.14,.02,n=>n.torus(.03,.008,12,5))})},skateboard(i){i.hand(ja,t=>{t.at(.03,-.12,0,0,.3,.1,e=>{e.paint("#d8a05a",.4).box(.13,.52,.02,0,0,0,.01);for(let n of[-.17,.17])for(let s of[-1,1])e.paint("#f2efe6",.5).at(s*.055,n,.045,0,0,ht/2,a=>a.cyl(.025,.025,0,-.012,0))})})},snake(i){i.part(0).paint("#5a8a3a",.6).tube([[-.24,.42,.12],[.1,.5,.24],[.24,.58,-.05],[-.12,.66,-.2],[-.22,.74,.08],[.08,.82,.2],[.22,.9,.18]],.042,8,t=>.5+.5*Math.min(1,t*4)),i.ball(.058,.25,.93,.19,1.3,.8,1.2,10),i.paint("#ffde3a",.9).ball(.012,.29,.955,.24).ball(.012,.23,.96,.25)},bees(i){i.meta.bees=7},parachute(i){i.part(0).paint("#c8402a",.2).box(.3,.34,.14,0,.62,-.23,.05,3),i.paint("#222",.3);for(let t of[-1,1])i.tube([[t*.12,.8,-.16],[t*.14,.83,.05],[t*.12,.5,i.R(.5)*i.sz+.012]],.02,5);i.paint("#f2efe6",.1).sheet((t,e)=>[.1+t*.35+e*.1,.6-e*.5+.05*Math.sin(t*9),-.32-.06*Math.sin(e*5+t*4)],8,8,t=>Math.floor(t*6)%2?te("#f2efe6"):te("#e0562a"))},fork(i){i.hand(Ai,t=>{t.paint(rn,1).tube([[0,-.06,.02],[0,.1,.02]],.009,5),t.box(.05,.012,.012,0,.1,.02,.004);for(let e of[-.02,0,.02])t.box(.008,.055,.01,e,.13,.02,.003,1);t.paint("#b8432a",.6).ball(.026,0,.16,.02,1.3,.9,1,8)})},hotpocket(i){i.hand(Ai,t=>{t.paint("#d8a05a",.3).box(.08,.16,.045,0,.08,.02,.02),t.paint("#e04a2a",.8).ball(.03,0,.165,.02,1.2,.5,.8,8)})},sandwich(i){i.hand([-1.35,0,-.18],t=>{t.at(0,.05,.03,.2,.5,0,e=>{for(let n of[-.028,.032])e.paint("#d8a868",.1).box(.15,.026,.13,0,n,0,.012);e.paint("#6a9a3a",.2).box(.16,.012,.14,0,-.008,0,.005),e.paint("#e8a0a0",.4).box(.145,.016,.125,0,.007,0,.005)})})},shrimp(i){i.hand(Ai,t=>{t.paint("#f08a6a",.6).at(0,.07,.02,e=>e.torus(.04,.022,14,7,4.2))})},mushroom(i){i.hand(Ai,t=>{t.paint("#f2ead8",.2).cyl(.022,.08,0,0,.02,.018),t.paint("#d8302a",.5).ball(.06,0,.09,.02,1,.65,1,14),t.paint("#fff",.3).ball(.012,.03,.12,.05).ball(.012,-.03,.115,.045).ball(.01,0,.128,.02)})},camera(i){i.hand(Ai,t=>{t.paint("#22222a",.5).box(.16,.1,.06,0,.06,.03,.015),t.paint("#111",1).at(0,.06,.06,ht/2,0,0,e=>e.cyl(.035,.05,0,0,0))})},mic(i){i.hand([-1.75,0,-.1],t=>{t.paint("#22222a",.5).tube([[0,-.1,.02],[0,.06,.02]],.017,7,e=>.8+e*.4),t.paint("#9aa0a6",.8).ball(.036,0,.09,.02,1,1,1,10)})},sign(i,t="#f2ede2"){i.hand([-1.7,0,.1],e=>{e.paint("#8a5a34",.3).box(.03,.55,.02,0,0,.03,.004),e.paint(t,.2).box(.36,.22,.02,0,.36,.04,.01)}),i.meta.sign=!0,i.meta.tall=.5},plunger(i){i.hand(Ke,t=>{t.paint("#c89a5a",.4).tube([[0,-.1,.03],[0,.18,.03]],.013,6),t.paint("#b5382a",.5).at(0,.18,.03,e=>e.lathe([[.02,0],[.055,.025],[.07,.07],[.06,.07],[0,.03]],{seg:14}))})},wrench(i){i.hand(Ai,t=>{t.paint(rn,1).box(.032,.18,.018,0,.06,.02,.006),t.at(0,.17,.02,0,0,ht*.72,e=>e.torus(.032,.013,12,6,4.6))})},hammer(i){i.hand(Ai,t=>{t.paint("#a8703a",.4).box(.026,.22,.026,0,.06,.02,.008),t.paint("#8a9096",.9).box(.13,.045,.045,0,.17,.02,.01)})},fish(i,t="#6a9ab8"){i.hand([-1,0,.1],e=>{ux(e,0,0,.06,t,1)})},puffer(i){i.hand(Ke,t=>{t.paint("#e8c86a",.5).ball(.085,0,.08,.05,1,1,1,14),t.paint("#c89a3a",.4);for(let e=0;e<18;e++){let n=e*2.4,s=1-2*(e+.5)/18,a=Math.sqrt(1-s*s);t.ball(.011,Math.cos(n)*a*.092,.08+s*.092,.05+Math.sin(n)*a*.092,1,1,1,5)}t.paint("#111",1).ball(.014,.04,.11,.115).ball(.014,-.04,.11,.115)})},lobster(i){i.hand([-1,0,.1],t=>{t.paint("#d8301e",.7).at(0,.02,.07,e=>{e.ball(.05,0,0,0,1,1,2,10),e.ball(.036,0,-.01,-.12,1.1,.8,1,8);for(let n of[-1,1])e.tube([[n*.03,0,.08],[n*.1,.03,.13],[n*.09,.05,.2]],.014,5),e.ball(.038,n*.09,.055,.23,.8,.6,1.4,8)})})},shark(i){i.part(11).at(0,.5,0,0,-.35,0,t=>{t.paint("#7a8a96",.6),t.at(.34,0,.02,0,0,0,e=>{e.ball(.17,0,.02,0,1.75,.95,.95,16,(n,s)=>s<-.25?te("#e8ecee"):te("#7a8a96")),e.at(.05,.15,0,0,0,-.5,n=>n.lathe([[.075,0],[0,.16]],{seg:8,sz:.25})),e.at(.36,.04,0,0,0,-ht/2,n=>n.lathe([[.07,-.12],[.03,.06],[.12,.17],[0,.12]],{seg:8,sz:.25})),e.paint("#111",1).ball(.018,-.14,.08,.14),e.paint("#fff",.4);for(let n=0;n<7;n++)e.at(-.26+Math.abs(n-3)*.012,.03,-.09+n*.03,0,0,.4,s=>s.lathe([[.016,0],[0,.045]],{seg:4}))})}),i.meta.wide=.3},piano(i){i.head(t=>{t.at(.02,.2,0,.1,0,.18,e=>{e.paint("#f6f2ea",.8).box(.42,.035,.18,0,.02,.02,.006),e.paint("#141214",.8);for(let n of[-.16,-.1,-.02,.04,.1,.18])e.box(.024,.03,.1,n,.045,-.02,.004);e.paint("#141214",.7).box(.44,.08,.06,0,.04,-.09,.01)})}),i.meta.tall=.1},anvil(i){i.head(t=>t.at(0,.2,0,0,0,-.08,e=>{e.paint("#3a3d42",.7).box(.2,.06,.18,0,.03,0,.012).box(.12,.08,.12,0,.09,0,.012).box(.32,.08,.17,0,.17,0,.015),e.at(.15,.17,0,0,0,-ht/2,n=>n.lathe([[.045,0],[0,.15]],{seg:10}))})),i.meta.tall=.26},trap(i){i.part(5).paint("#6a6460",.7).at(.09,.09,.03,1.2,0,0,t=>{t.torus(.1,.012,20,5);for(let e=0;e<10;e++){let n=e/10*Xi;t.at(Math.cos(n)*.1,Math.sin(n)*.1,0,0,0,n+ht/2,s=>s.lathe([[.012,0],[0,.04]],{seg:4}))}})},moon(i){i.hand([-.4,0,.3],t=>{}),i.part(0).paint("#e8e4d4",.2).glow(.75).ball(.085,.17,.4,i.R(.4)*i.sz*.75,1,1,1,14),i.paint("#b8b4a2",.1).glow(.4).ball(.02,.2,.43,i.R(.4)*i.sz*.75+.066,1,1,.5,7).ball(.014,.15,.39,i.R(.4)*i.sz*.75+.078,1,1,.5,6),i.glow(0),i.meta.moon=!0},tv(i){i.part(0).at(0,.62,i.R(.6)*i.sz+.1,.1,0,.06,t=>{t.paint("#1a1a1e",.7).box(.62,.38,.05,0,0,0,.012),t.paint("#3a5a7a",1).box(.58,.34,.01,0,0,.024,.004),t.paint("#cfe",.8);for(let[e,n]of[[.4,.2],[1.5,.16],[2.8,.22],[4.1,.17],[5.2,.14]])t.tube([[.05,.02,.031],[.05+Math.cos(e)*n,.02+Math.sin(e)*n*.6,.031]],.003,3)}),i.meta.wide=.08,i.pose.armL=[-.9,0,-.2],i.pose.armR=[-.9,0,.2]},vending(i){i.part(0).at(0,.7,-.3,-.12,0,0,t=>{t.paint("#c8242c",.6).box(.8,1.5,.3,0,0,0,.03),t.paint("#dff2f6").glow(.5).box(.5,1,.02,-.08,.12,.15,.01),t.glow(0);for(let e=0;e<12;e++)t.paint(["#f0c02a","#3a8ad0","#5aa84a","#e8662a"][e%4],.4).box(.09,.14,.02,-.26+e%4*.12,.48-Math.floor(e/4)*.3,.165,.01)}),i.meta.tall=.2,i.meta.wide=.2},ladder(i){i.part(0).at(.1,.72,i.R(.6)*i.sz+.06,0,0,.5,t=>{t.paint("#d8b06a",.3);for(let e of[-1,1])t.box(.03,1.3,.03,e*.1,0,0,.006);for(let e=0;e<6;e++)t.box(.2,.025,.022,0,-.5+e*.2,0,.005)}),i.pose.armR=[-.8,0,.1],i.pose.armL=[-.9,0,-.1],i.meta.tall=.15,i.meta.wide=.12},surf(i){i.hand(ja,t=>{t.at(.09,.12,-.03,0,.25,-.06,e=>{let n=[];for(let s=0;s<=20;s++){let a=s/20;n.push([.13*Math.sin(a*ht)**.6,-.55+a*1.2])}for(let s=19;s>0;s--){let a=s/20,r=-.55+a*1.2,o=Math.abs(r-.15)<.16?Math.sqrt(.0256-(r-.15)**2)*.9:0;n.push([-.13*Math.sin(a*ht)**.6+o,r])}e.paint("#f2c84a",.7).cut(n,.035),e.paint("#e0562a",.6).box(.02,1.1,.04,.02,.05,0,.003)})}),i.meta.tall=.1},jumprope(i){i.hand([-.7,0,.3],t=>t.paint("#e8557a",.5).box(.03,.1,.03,0,0,0,.01)),i.part(0).paint("#e8557a",.4).tube([[.32,.5,.24],[.36,.2,.2],[0,.03,.26],[-.36,.2,.2],[-.32,.5,.24]],.01,5),i.pose.armL=[-.7,0,-.3]},yarn(i){i.hand(Ke,t=>{t.paint("#a86ac8",.1).ball(.075,0,.05,.04,1,1,1,12,(e,n,s)=>At("#a86ac8",.85+.2*Math.sin((e+n)*20))),t.paint(rn,.9).tube([[-.08,.12,.06],[.08,0,.02]],.006,4).tube([[.08,.13,.06],[-.07,-.01,.02]],.006,4)})},gift(i,t="#c8202a"){i.hand([-.95,0,-.35],e=>{}),i.pose.armL=[-.95,0,.35],i.part(0).at(0,.54,i.R(.54)*i.sz+.13,e=>{e.paint(t,.4).box(.24,.18,.18,0,0,0,.01),e.paint("#f2d98a",.7).box(.04,.184,.184,0,0,0,.004).box(.244,.04,.184,0,0,0,.004);for(let n of[-1,1])e.at(n*.035,.11,0,0,0,n*.5,s=>s.torus(.03,.01,12,5))})},laptop(i){i.hand([-.95,0,-.35],t=>{}),i.pose.armL=[-.95,0,.35],i.part(0).at(0,.5,i.R(.5)*i.sz+.13,t=>{t.paint("#b8bcc2",.8).box(.28,.014,.18,0,0,0,.006),t.at(0,.09,.1,.35,0,0,e=>{e.box(.28,.18,.012,0,0,0,.006),e.paint("#bfe0ff").glow(.7).box(.26,.16,.004,0,0,-.008,.003),e.glow(0)})})},pills(i){i.hand(Ai,t=>{t.paint("#e8862a",.7).cyl(.036,.09,0,.02,.02),t.paint("#fff",.4).cyl(.04,.028,0,.11,.02),t.paint("#fff",.2).cyl(.037,.04,0,.04,.02)})},grapefruit(i){i.hand(Ai,t=>{t.paint("#f0a05a",.4).ball(.07,0,.07,.03,1,.95,1,14),t.paint("#e8606a",.6).at(0,.08,.085,ht/2-.1,0,0,e=>e.cyl(.055,.02,0,0,0,.055,14))})},cheese(i){i.hand(Ke,t=>{t.paint("#8a5a34",.3).box(.26,.02,.18,0,.02,.07,.01),t.paint("#f2c84a",.4).cut([[-.09,.03],[.05,.03],[.05,.11]],.08,.07),t.paint("#e8dcb8",.3).cyl(.05,.035,.07,.03,.04,.05,14),t.paint("#a8404a",.5).ball(.02,-.03,.045,.14).ball(.02,.02,.045,.14)})},pillow(i){i.head(t=>t.paint("#5a6a8a",.1).at(0,-.23,-.02,ht/2,0,0,e=>e.torus(.19,.085,22,9,Xi)))},popcorn(i){i.hand(Ke,t=>{t.at(0,-.03,.05,e=>e.lathe([[.05,0],[.075,.15],[0,.15]],{seg:12,tint:(n,s)=>Math.sin(s*6)>0?te("#e0352f"):te("#fff")}));for(let e=0;e<12;e++)t.paint(e%3?"#fff3c8":"#f7dc8a",.1).ball(.022,Math.cos(e*2.4)*.05,.13+e%4*.012,.05+Math.sin(e*2.4)*.05,1,1,1,5)})},casserole(i){i.hand([-.95,0,-.35],t=>{}),i.pose.armL=[-.95,0,.35],i.part(0).at(0,.53,i.R(.53)*i.sz+.14,t=>{t.paint("#3a7a9a",.7).box(.3,.08,.2,0,0,0,.03),t.paint("#e8b04a",.3).box(.26,.02,.16,0,.04,0,.01),t.paint("#dfe8ee",.9).box(.305,.008,.205,0,.055,0,.004)})},bomb(i){i.part(0);for(let t=0;t<5;t++)i.paint("#c8302a",.3).at(-.13+t*.065,.48,i.R(.5)*i.sz+.02-Math.abs(t-2)*.018,e=>e.cyl(.032,.2,0,0,0,.032,10));i.paint("#1a1a1e",.4).box(.13,.08,.05,0,.6,i.R(.6)*i.sz+.05,.01),i.paint("#ff3a1a").glow(1).box(.095,.045,.004,0,.6,i.R(.6)*i.sz+.077,.002).glow(0),i.meta.bomb=!0},balloon2(i){i.part(11);let t=["#f2c230","#3a8ad8","#4aa85a","#e36aa8","#f07a2a","#8a5ac8","#e0352f"];for(let e=0;e<9;e++){let n=e*2.4,s=.13+.03*e;i.paint(t[e%7],.9).ball(.15,Math.cos(n)*s,1.78+e%3*.12,Math.sin(n)*s*.5,1,1.18,1,12),i.paint("#ddd",.1).tube([[Math.cos(n)*s,1.6+e%3*.12,Math.sin(n)*s*.5],[.2,.9,.2]],.003,3)}i.meta.tall=.75,i.meta.wide=.2}};function yc(i,t,e,n,s,a=1){i.at(t,e,n,0,0,0,a,r=>{r.paint(s,.15).ball(.1,0,0,0,1.05,.95,.9,12).ball(.072,0,.13,.035,1.1,.95,.95,12);for(let o of[-1,1])r.at(o*.045,.18,.03,0,0,-o*.25,l=>l.lathe([[.027,0],[0,.05]],{seg:5,sz:.6}));r.tube([[.07,-.05,-.03],[.16,-.06,.02],[.17,.05,.04]],.018,6),r.paint("#5ac83a",1).ball(.014,-.028,.14,.096,1,1.1,.5,7).ball(.014,.028,.14,.096,1,1.1,.5,7),r.paint("#e88a8a",.5).ball(.009,0,.12,.105)})}function cx(i){i.at(.44,.92,.12,0,-.25,.1,t=>{t.paint("#f6f3ea",.25),t.ball(.17,.12,-.02,0,1.45,.95,.95,16),t.at(.36,.05,0,0,0,-1.1,e=>e.lathe([[.07,0],[0,.14]],{seg:8,sz:.5})),t.tube([[0,.05,.02],[-.1,.2,.05],[-.16,.24,.07],[-.22,.17,.09]],.05,9,e=>1.2-e*.25),t.ball(.062,-.23,.17,.09,1.15,.95,1,12),t.paint("#f0862a",.6).at(-.285,.155,.09,0,0,1.75,e=>e.lathe([[.032,0],[.02,.05],[0,.075]],{seg:8})),t.paint("#111",1).ball(.011,-.25,.195,.146).ball(.011,-.25,.195,.034),t.paint("#e8e4d8",.2);for(let e of[-1,1])t.at(.1,.06,e*.12,e*-.9,0,-.35,n=>n.ball(.13,0,.06,0,1.25,1,.2,10));t.paint("#f0862a",.5);for(let e of[-1,1])t.tube([[.12,-.15,e*.05],[.18,-.25,e*.06]],.012,5)}),i.meta.wide=.35}function ux(i,t,e,n,s,a){i.at(t,e,n,0,0,.25,a,r=>{r.paint(s,.8).ball(.075,0,0,0,1.9,.95,.5,14,(o,l)=>l<-.2?te("#e8eef0"):te(s)),r.at(.15,0,0,0,0,-ht/2,o=>o.lathe([[.012,-.02],[.07,.09],[0,.05]],{seg:6,sz:.25})),r.paint("#111",1).ball(.011,-.09,.018,.034)})}var dx=[[0,.3,-.1],[0,.47,.22],[-.09,.3,.16],[.09,.3,.16],[-.09,.28,-.2],[.09,.28,-.2],[0,.6,.45],[0,.6,.4],[0,.6,.4],[0,.47,.5],[0,.45,.52],[0,.4,-.3]];function fx(){let i=new vn,t="#c8965a",e="#a87440",n="#f2e8d8";i.part(0).paint(t,.12).ball(.165,0,.36,.1,.95,1,1.15,14).ball(.15,0,.35,-.16,.98,1,1.1,14).ball(.15,0,.36,-.03,.98,.95,1.3,14),i.paint(n,.1).ball(.115,0,.32,.215,.9,1.1,.7,12),i.paint("#c8202a",.5).at(0,.46,.205,1,0,0,s=>s.torus(.108,.022,20,6)),i.paint(Wi,1).ball(.03,0,.375,.305,1,1,.4,10),i.part(1).paint(t,.12).ball(.15,0,.6,.31,1,.94,.96,14),i.paint(n,.12).ball(.088,0,.555,.44,.95,.8,1.25,12).ball(.05,0,.66,.42,.6,1.5,.6,9),i.paint("#1c1412",.95).ball(.03,0,.592,.548,1.2,.85,.8,9);for(let s of[-1,1])i.paint(e,.1).at(s*.125,.66,.29,.1,0,s*.35,a=>a.ball(.07,s*.02,-.075,0,.55,1.55,.95,10));i.part(6).paint("#17110f",1);for(let s of[-1,1])i.ball(.021,s*.062,.635,.443,1,1.15,.6,9);i.paint("#fff",1).glow(.7);for(let s of[-1,1])i.ball(.007,s*.062-.006,.645,.456,1,1,.5,5);i.glow(0),i.part(7).paint(e,.1).ball(.02,-.062,.685,.425,1.3,.6,.6,7),i.part(8).ball(.02,.062,.685,.425,1.3,.6,.6,7),i.part(9).paint("#5a3a2a",.3).tube([[-.04,.522,.505],[0,.51,.535],[.04,.522,.505]],.006,5),i.part(10).paint("#e8707a",.7).box(.045,.075,.014,.012,.47,.525,.007);for(let[s,a,r]of[[2,-.09,.16],[3,.09,.16],[4,-.095,-.2],[5,.095,-.2]])i.part(s).paint(t,.12).limb([a,.3,r],[a,.07,r+.01],s>3?.066:.052,.042),i.paint(n,.12).ball(.05,a,.04,r+.02,.95,.72,1.2,9);return i.part(11).paint(t,.1).tube([[0,.4,-.3],[0,.52,-.42],[0,.66,-.42]],.036,7,s=>1.1-s*.5),i.paint(n,.1).ball(.03,0,.67,-.42,1,1.4,1,7),{geo:i.build(),spec:{h:1,w:1},pose:{armL:[0,0,0],armR:[0,0,0]},meta:{dog:!0,tall:-.55},unknown:[],pivot:dx}}function vc(i,t=0){if(i==="dog")return fx();let e=sx(i),n=new bc(e,t||js(i));n.hairC="#5a3a22";for(let[y,m]of e.tok)ds[y]&&(n.hairC=m||n.pick(ex));for(let[y,m]of e.tok)y==="skin"&&(n.skin=m);n.hands=n.skin;let s=null;for(let[y,m]of e.tok)ds[y]&&(s=[y,m||n.hairC]);for(let[y,m]of e.tok)y==="pants"&&(n.legs=m),y==="shoes"&&(n.shoes=m),y==="inner"&&(n.inner=m);let a=e.tok.find(y=>y[0]==="pants"),r=e.tok.find(y=>y[0]==="shoes");n.part(0);for(let[y,m]of e.tok)on[y]&&(n.part(0),on[y](n,m));a&&(n.legs=a[1]),r&&(n.shoes=r[1]),n.top||(n.top=n.pick(["#5a7d9a","#a8584a","#6a7f5a","#8a6a9a","#c2a05a","#4a5a6a"])),n.suit?yl(n.part(0),n.suit,n.inner||ai,n.tie||n.pick(["#a32a2a","#2a4a7a","#5a3a6a","#3a6a4a"])):n.tie&&!n.done&&n.patch(.42,.845,y=>y>.92?.13:.1-.05*y,n.tie,.012,.5,0,4,8);let o=e.w,l=te(n.top),h=n.gloss??.22,c=n.shorts?te(n.shorts):te(n.legs);n.sheeted||(n.part(0).paint(n.top,h).lathe(n.prof,{seg:18,sz:n.sz,tint:(y,m)=>{let g=y<.325?c:l;return n.vest&&y>.33&&(g=te(n.vest)),n.stripe&&y>=.325&&Math.sin(m*11)>.4&&(g=te(n.stripe)),At(g,y<.4?.82+.45*(y-.26)/.35:y>.8?1-(y-.8)*2.2:1)}}),n.shorts&&n.part(0).paint(n.shorts,.15).lathe([[0,.25],[n.R(.3)+.01,.26],[n.R(.36)+.012,.36],[n.R(.4)+.006,.41]],{seg:20,sz:n.sz+.02}));for(let y of[-1,1]){n.part(y<0?2:3);let m=[y*.19*(.7+.3*o),.765,0],g=[y*.245*o,.47,.03],M=n.fat||1,E=n.sleeveC||(n.vest?n.inner:n.top);if(n.sheeted){n.paint("#f2efe8",.05).ball(.075,y*.3,.62,.1);continue}if(n.sleeve>.9)n.paint(E,h).limb(m,g,.066*M,.056*M);else if(n.paint(n.skin,.3).limb(m,g,.052,.046),n.sleeve>.05){let b=n.sleeve;n.paint(E,h).limb(m,[m[0]+(g[0]-m[0])*b,m[1]+(g[1]-m[1])*b,.03*b],.07,.068)}n.cast&&y>0&&n.paint("#f4f0e6",.1).limb([m[0]+(g[0]-m[0])*.4,.65,.01],g,.072,.07),n.paint(n.hands,.3).ball(.062*(n.fat?1.15:1),y*.25*o,.435,.034,1,1.05,1,9),n.at(y*.215*o,.44,.065,0,0,0,b=>b.ball(.026,0,0,0,1,1.3,1,6))}for(let y of[-1,1]){n.part(y<0?4:5);let m=y*.09*(.75+.25*o),g=(n.legR||.072)*(n.fat||1)*(e.round?1.12:1);if(n.sheeted)continue;n.paint(n.legs,.2).limb([m,.31,0],[m,.09,.005],g,g*.9),n.shorts&&n.paint(n.shorts,.15).limb([m,.31,0],[m,.21,0],g*1.25,g*1.28),n.boots&&n.paint(n.boots,.5).limb([m,.2,0],[m,.09,.005],g*1.12,g*1.12);let M=n.shoes;(n.oneshoe||n.onesock)&&y>0&&(M=n.onesock?"#f2ede2":n.skin),n.paint(M,n.shoes===n.skin?.3:.6),n.ball(.075,m,.052,.035,.92*(n.fat||1),.7,1.35,10,(E,b)=>b<-.55&&M!==n.skin?At(M,.5):null),n.heels&&n.cyl(.014,.06,m,0,-.04,.02,7)}n.sheeted||(n.head(y=>{if(y.paint(n.skin,.42).ball(xc,0,0,0,1,.97,.96,20,(m,g,M)=>At(n.skin,g<-.45?1+(g+.45)*.45:1)),!n.wrap&&!n.noHair)for(let m of[-1,1])y.paint(At(n.skin,.95),.35).ball(.05,m*.25,-.005,-.01,.55,1,.8,10)}),n.part(0).paint(At(n.skin,.82),.3).cyl(.075,.08,0,.83,0,.07,12)),s&&!n.noHair&&ds[s[0]](n,s[1]);for(let[y,m]of e.tok)Js[y]&&Js[y](n,m);for(let[y,m]of e.tok)Ri[y]&&Ri[y](n,m);let f="#17110f";if(!n.meta.noEyes){n.part(6);for(let y of[-1,1]){let m=n.sheeted?.258:n.hz(.088,.015);n.paint(f,1).ball(n.sheeted?.04:.029,y*.088,1.115,m-(n.sheeted?-.012:.004),.95,1.4,.55,9),n.paint("#fff",1).glow(.7).ball(.0095,y*.088-.009,1.131,m+.0125,1,1,.5,6),n.glow(0)}if(!n.sheeted&&!n.wrap)for(let y of[-1,1])n.part(y<0?7:8).paint(s&&s[0]!=="bald"?At(n.hairC,.8):At(n.skin,.55),.2),n.tube([[y*.045,1.187,n.hz(.045,.09)+.008],[y*.09,1.196,n.hz(.09,.1)+.008],[y*.132,1.183,n.hz(.132,.083)+.006]],.0125,6,m=>1.1-Math.abs(m-.4)*.6)}if(!n.meta.noMouth){let y=n.meta.bigmouth||1,m=n.meta.lips;n.part(9).paint(m||f,m?.6:.3).at(0,1.03,.238,.22,0,0,g=>g.at(0,0,0,0,0,ht+.42,M=>M.torus(.052*y,m?.0135:.0085,16,6,ht-.84))),n.part(10).paint(m||f,.3).ball(.036,0,.992,.228,1.1*y,1,.45,12),n.paint("#d8606a",.4).ball(.022,0,.976,.238,1.1*y,.7,.35,8),n.noNose||n.part(1).paint(At(n.skin,.93),.4).ball(.026,0,1.066,.25,.95,.85,.9,9)}for(let[y,m]of e.tok)Qa[y]&&Qa[y](n,m);let d=y=>ds[y]||Js[y]||Ri[y]||on[y]||Qa[y]||["pants","shoes","inner","skin"].includes(y),p=e.tok.map(y=>y[0]).filter(y=>!d(y));return{geo:n.build(),spec:e,pose:n.pose,meta:n.meta,unknown:p,skin:n.skin,top:n.top}}var cM={HAIR:Object.keys(ds),FACE:Object.keys(Js),HAT:Object.keys(Ri),WEAR:Object.keys(on),HOLD:Object.keys(Qa)};var px=`
precision highp float;
in vec3 position; in vec4 normal; in vec4 aCol; in vec4 aEx;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
uniform vec4 uB[${Ks*3}];
out vec3 vN; out vec3 vW; out vec3 vC; out vec2 vG; out float vY;
void main() {
  int b = int(aEx.x + .5) * 3;
  vec4 p = vec4(position, 1.);
  vec3 q = vec3(dot(uB[b], p), dot(uB[b + 1], p), dot(uB[b + 2], p));
  vec3 n = vec3(dot(uB[b].xyz, normal.xyz), dot(uB[b + 1].xyz, normal.xyz), dot(uB[b + 2].xyz, normal.xyz));
  vec4 w = modelMatrix * vec4(q, 1.);
  vW = w.xyz; vN = mat3(modelMatrix) * n; vC = aCol.rgb * aCol.rgb; vG = aEx.yz / 255.; vY = position.y;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,mx=`
precision highp float;
uniform vec3 uUp, uDn, uKey, uKeyDir, uLiftPos, uLiftCol, uTint, uAdd;
uniform float uFade, uGhost, uFog; uniform vec3 uFogCol;
in vec3 vN; in vec3 vW; in vec3 vC; in vec2 vG; in float vY;
out vec4 o;
float h2(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
void main() {
  if (uFade < 1. && h2(gl_FragCoord.xy) > uFade) discard;
  vec3 n = normalize(vN);
  float h = n.y * .5 + .5;
  vec3 amb = mix(uDn, uUp, h * h * (3. - 2. * h));
  float k = max(dot(n, uKeyDir) * .7 + .3, 0.); k *= k;
  vec3 L = uLiftPos - vW; float d2 = dot(L, L);
  float nl = max(dot(n, L * inversesqrt(d2)) * .62 + .38, 0.);
  vec3 lamp = uLiftCol * nl * 2.1 / (1. + d2 * .42);
  float foot = .55 + .45 * smoothstep(0., .42, vY);
  vec3 lin = vC * (amb + uKey * k + lamp) * foot;
  vec3 H = normalize(uKeyDir + vec3(0., 0., 1.1));
  float s = pow(max(dot(n, H), 0.), mix(10., 90., vG.x)) * vG.x;
  lin += (uKey * .8 + lamp * .35) * s * .55;
  float rim = pow(1. - clamp(n.z, 0., 1.), 3.2);
  lin += (uUp * .5 + uKey * .28 + vec3(.05, .07, .1)) * rim * (.25 + .75 * h);
  lin = mix(lin, vC * 1.15 + .02, vG.y);
  lin = lin * uTint + uAdd;
  if (uGhost > 0.) lin = mix(lin, vec3(dot(lin, vec3(.3, .5, .2))) * vec3(.62, .95, 1.25) + vec3(.03, .06, .09) + rim * vec3(.2, .4, .5), uGhost);
  if (uFog > 0.) lin = mix(lin * (1. - uFog * .75), uFogCol, uFog * uFog * .93);
  o = vec4(sqrt(max(lin, 0.)), 1.);
}`,gx=new wi({glslVersion:Vi,vertexShader:px,fragmentShader:mx});function hn(i={}){let t=e=>new zt(...e);return{uUp:{value:t(i.up||[.42,.4,.36])},uDn:{value:t(i.dn||[.1,.09,.09])},uKey:{value:t(i.key||[.75,.62,.45])},uKeyDir:{value:new U(...i.dir||[.35,.65,.7]).normalize()},uTint:{value:t(i.tint||[1,1,1])}}}var xl=new ne,yx=new ei,xx=new _i,bx=new U,vx=new U,_x=[-1,0,0,0,-1,-1,1,1,1,1,1,1],Qs=new Map;function ad(i,t){let e=i+"|"+t;if(Qs.has(e))return!1;let n=vc(i,t);return n.uses=0,Qs.set(e,n),!0}var ln=class{constructor(t,e=0,n=null){let s=t+"|"+e,a=Qs.get(s);a||(a=vc(t,e),a.uses=0,Qs.set(s,a)),a.uses++,this.b=a,this.key=s,this.bones=Array.from({length:Ks*3},()=>new se),this.local=Array.from({length:Ks},()=>({r:[0,0,0],t:[0,0,0],s:[1,1,1]})),this.world=Array.from({length:Ks},()=>new ne),this.u={uB:{value:this.bones},uFade:{value:1},uGhost:{value:0},uFog:{value:0},uFogCol:{value:new zt(1,.9,.72)},uAdd:{value:new zt(0,0,0)},uLiftPos:On.uLiftPos,uLiftCol:On.uLiftCol},this.mat=gx.clone(),this.setLight(n||hn()),this.mesh=new ye(a.geo,this.mat),this.mesh.frustumCulled=!1,this.spec=a.spec,this.meta=a.meta,this.rw=a.spec.h,this.scale=(a.spec.kid?.7:1)*a.spec.h,this.headS=a.spec.baby?1.5:a.spec.kid?1.22:1,this.x=0,this.y=0,this.z=0,this.face=0,this.dir=0,this.speed=0,this.t=Math.random()*100,this.phase=Math.random()*6,this.mood=0,this.talk=0,this.wave=0,this.panic=0,this.sit=0,this.sleep=0,this.lean=0,this.dance=0,this.up=0,this.sq=0,this.sqv=0,this.blink=1+Math.random()*3,this.lz=0,this.lx=0,this.lvx=0,this.lvz=0,this.brow=0,this.shake=0,this.hop=0,this.air=0,this.climb=0,this.pose()}setLight(t){this.light=t,this.mat.uniforms={...this.u,uUp:t.uUp,uDn:t.uDn,uKey:t.uKey,uKeyDir:t.uKeyDir,uTint:t.uTint}}bump(t){this.sqv+=t}dispose(){this.mat.dispose(),--this.b.uses<=0&&Qs.size>90&&(this.b.geo.dispose(),Qs.delete(this.key))}update(t){this.t+=t;for(let e=Math.max(1,Math.ceil(t/.009)),n=t/e;e-- >0;)this.sqv+=(-this.sq*260-this.sqv*15)*n,this.sq=Math.max(-.4,Math.min(.32,this.sq+this.sqv*n));for(let e=Math.max(1,Math.ceil(t/.016)),n=t/e;e-- >0;)this.lvx+=(-this.lx*70-this.lvx*5-this.speed*this.dir*2.2)*n,this.lx=Math.max(-.9,Math.min(.9,this.lx+this.lvx*n)),this.lvz+=(-this.lz*60-this.lvz*4-this.sqv*.5)*n,this.lz=Math.max(-1,Math.min(1,this.lz+this.lvz*n));this.dir+=(this.face-this.dir)*Math.min(1,t*12),this.phase+=t*(3+this.speed*7.2),this.blink-=t,this.blink<-.13&&(this.blink=1.2+Math.random()*4),this.pose()}pose(){let t=this.local,e=this.t,n=this.b.pose,s=this.meta,a=Math.min(1,this.speed/2.4),r=this.phase,o=Math.sin(r),l=Math.sin(e*2.1),h=this.panic,c=this.dance,f=this.sit,d=this.beat??e*7;for(let w of t)w.r[0]=w.r[1]=w.r[2]=0,w.t[0]=w.t[1]=w.t[2]=0,w.s[0]=w.s[1]=w.s[2]=1;let p=1+this.sq,u=1-this.sq*.62;t[0].t[1]=Math.abs(o)*.055*a+l*.006*(1-a)+c*Math.abs(Math.sin(d))*.06-f*.17,t[0].r[2]=o*.07*a+this.lean+c*Math.sin(d/2)*.16+this.shake*Math.sin(e*60)*.05,t[0].r[0]=a*.13+this.sleep*.1,t[1].r[2]=-o*.05*a+Math.sin(e*.9+1)*.035*(1-a)-this.lean*.5+this.sleep*.35+c*Math.sin(d/2+.8)*.18,t[1].r[0]=this.sleep*.38-this.up*.3+h*Math.sin(e*23)*.05,t[1].r[1]=Math.sin(e*.63+2)*.12*(1-a),t[1].t[1]=this.talk*Math.abs(Math.sin(e*11))*.018,t[1].s[0]=t[1].s[1]=t[1].s[2]=this.headS;for(let w of[-1,1]){let v=t[w<0?2:3],x=w<0?n.armL:n.armR,T=x[0]!==0||x[2]!==0;if(v.r[0]=x[0]+(T?.05*o*a:-w*o*.75*a)+(T?0:l*.02),v.r[1]=x[1],v.r[2]=-x[2]*(w<0,1)*1+w*(.06+.02*l),T&&(v.r[2]=x[2]+w*.02*l),!T||h>.5){let C=Math.max(w>0?this.wave:0,0);v.r[0]+=(-2.75-v.r[0])*Math.max(C,h),v.r[2]+=w*(C*(.25+.4*Math.sin(e*13))+h*(.35+.35*Math.sin(e*19+w))),v.r[0]+=c*(-1.3-.7*Math.sin(d+w)),v.r[2]+=c*w*.5,v.r[0]+=this.climb*(-2.7-v.r[0]+.45*w*Math.sin(r*1.2)),v.r[0]+=this.air*(-2.4-v.r[0]),v.r[2]+=this.air*w*.5}}for(let w of[-1,1]){let v=t[w<0?4:5];v.r[0]=w*o*.85*a-f*1.45+this.climb*(-.5+.45*w*Math.sin(r*1.2))+this.air*(.35*w),v.t[1]=Math.max(0,w*Math.cos(r))*.05*a-f*.17,v.t[2]=f*.05,c&&(v.t[1]+=c*Math.max(0,w*Math.sin(d))*.06)}let y=this.sleep>.5||this.blink<0?.12:1;t[6].s[1]=y*(1+h*.3),t[6].s[0]=1+h*.2;let m=this.mood;for(let w of[-1,1]){let v=t[w<0?7:8];v.r[2]=w*(m<0?m*-.42:-m*.1)*(this.brow<0?-1:1)+h*w*.35*-1,v.t[1]=(m>0?m*.02:0)+h*.035+(this.brow<0?this.brow*.008:0)}let g=Math.max(this.talk>0?Math.max(0,Math.sin(e*17)*.6+Math.sin(e*11.3)*.5)*this.talk:0,h),M=g>.15?1:0;t[9].s[0]=M?.001:1-Math.abs(m)*.05,t[9].s[1]=M?.001:m>=0?.35+m*.75:m*.9,M&&(t[9].s[2]=.001),!M&&m<0&&(t[9].t[1]=-.012),t[10].s[0]=M?.75+.3*g:.001,t[10].s[1]=M?.35+.95*g:.001,t[10].s[2]=M?1:.001,t[11].r[2]=this.lx,t[11].r[0]=this.lz*.4,t[11].t[1]=this.lz*.05,s.goose&&(t[11].r[2]+=Math.sin(e*9)*.05+h*Math.sin(e*25)*.2,t[11].t[1]+=Math.abs(Math.sin(e*9))*.01),s.balloon&&(t[11].r[2]+=Math.sin(e*1.3)*.06),s.dog&&this.dogpose(t,u,p);let E=this.b.pivot||nd;for(let w=0;w<Ks;w++){let v=t[w],x=E[w],T=_x[w];xl.compose(bx.set(x[0]+v.t[0],x[1]+v.t[1],x[2]+v.t[2]),yx.setFromEuler(xx.set(v.r[0],v.r[1],v.r[2])),vx.set(v.s[0],v.s[1],v.s[2]));let C=xl.elements;C[12]-=C[0]*x[0]+C[4]*x[1]+C[8]*x[2],C[13]-=C[1]*x[0]+C[5]*x[1]+C[9]*x[2],C[14]-=C[2]*x[0]+C[6]*x[1]+C[10]*x[2],T>=0?this.world[w].multiplyMatrices(this.world[T],xl):this.world[w].copy(xl);let R=this.world[w].elements,N=w*3;this.bones[N].set(R[0],R[4],R[8],R[12]),this.bones[N+1].set(R[1],R[5],R[9],R[13]),this.bones[N+2].set(R[2],R[6],R[10],R[14])}let b=this.scale;this.mesh.position.set(this.x,this.y+this.hop,this.z),this.mesh.rotation.set(0,this.dir*.95,0),this.mesh.scale.set(b*u,b*p,b*u)}dogpose(t){let e=this.t,n=Math.min(1,this.speed/2),s=this.phase*1.3,a=this.sit,r=this.wag??.35;for(let o of t)o.r[0]=o.r[1]=o.r[2]=0,o.t[0]=o.t[1]=o.t[2]=0,o.s[0]=o.s[1]=o.s[2]=1;t[0].r[0]=-.72*a+.1*Math.sin(s)*n,t[0].t[1]=.03*a+Math.abs(Math.sin(s))*.07*n,t[1].r[0]=.62*a+Math.sin(e*1.1)*.05-this.up*.25-.08*Math.sin(s)*n,t[1].r[2]=(this.tiltHead||0)+Math.sin(e*.7)*.05,t[1].r[1]=Math.sin(e*.5)*.2*(1-this.up),t[2].r[0]=.72*a+Math.sin(s)*n,t[3].r[0]=.72*a+Math.sin(s+.6)*n,t[2].t[2]=t[3].t[2]=.02*a,t[4].r[0]=-.75*a-Math.sin(s)*n,t[5].r[0]=-.75*a-Math.sin(s+.6)*n;for(let o of[4,5])t[o].t[1]=-.13*a,t[o].t[2]=.12*a;t[11].r[2]=Math.sin(e*(7+r*14))*(.15+r*.75),t[11].r[0]=a*.9,t[6].s[1]=this.blink<0?.12:1,t[10].s[1]=r>.5||n>.3?1:.001,t[10].s[0]=t[10].s[2]=r>.5||n>.3?1:.001,t[10].r[0]=Math.sin(e*9)*.12;for(let o of[7,8])t[o].t[1]=this.up*.012,t[o].r[2]=(o===7?-1:1)*.25}get top(){return this.y+this.hop+(1.36+(this.headS-1)*.4+(this.meta.tall||0))*this.scale*(1+this.sq)}};var bl=null,ri=class{constructor(t,e){if(typeof t=="function"){let s=new vn;t(s),t=s.build()}bl=bl||new ln("o bald",1,hn()),this.mat=bl.mat.clone(),this.u={};let n=Array.from({length:36},(s,a)=>new se(a%3===0?1:0,a%3===1?1:0,a%3===2?1:0,0));this.mat.uniforms={...bl.mat.uniforms,uB:{value:n},uFade:{value:1},uGhost:{value:0},uFog:{value:0},uAdd:{value:new zt(0,0,0)}},this.light(e||hn()),this.mesh=new ye(t,this.mat),this.mesh.frustumCulled=!1}light(t){Object.assign(this.mat.uniforms,{uUp:t.uUp,uDn:t.uDn,uKey:t.uKey,uKeyDir:t.uKeyDir,uTint:t.uTint})}dispose(){this.mesh.geometry.dispose(),this.mat.dispose()}};var Be=Math.PI,rd=Be*2,Ii="#aab0b6",fs="#d9a441",_c="#1a1614",Mc={bowling:["roof",i=>{i.paint("#1d3a8a",1).ball(.17,0,.17,0,1,1,1,20),i.paint("#0a0a14",.2).ball(.022,-.03,.31,.09).ball(.022,.04,.31,.09).ball(.022,0,.27,.135)}],helium:["roof",i=>{i.paint("#d8402a",.7).cyl(.1,.32,0,0,0,.1,18).ball(.1,0,.32,0,1,.7,1,16),i.paint(fs,.9).cyl(.025,.08,0,.36,0),i.paint("#f2c230",.9).ball(.1,.05,.56,0,1,1.15,1,14)}],oil:["roof",i=>{i.paint("#c8302a",.8).at(0,0,0,t=>t.lathe([[0,0],[.11,0],[.11,.1],[.04,.19],[.02,.2],[.008,.34],[0,.34]],{seg:16})),i.paint("#e8d8b0",.4).cyl(.112,.05,0,.03,0,.112,16,0)}],brake:["front",i=>{i.paint("#2a2a2e",.4).at(0,.05,.03,0,0,-.5,t=>{t.box(.05,.3,.05,0,.12,0,.02),t.paint("#e33",.7).ball(.03,0,.29,0)}),i.paint(Ii,.9).box(.14,.05,.07,0,0,.02,.015)}],gum:["under",i=>{i.paint("#e86ab0",.8).ball(.07,0,-.03,0,1.3,.6,1),i.tube([[.02,-.04,0],[0,-.18,.01],[.03,-.32,0]],.022,7,t=>1.2-t*.9),i.ball(.028,.03,-.33,0)}],cable:["roof",i=>{i.paint(Ii,.9);for(let t=0;t<4;t++)i.at(0,.04+t*.05,0,Be/2,0,t,e=>e.torus(.15-t%2*.012,.026,24,6))}],cutters:["front",i=>{i.paint("#c8302a",.5);for(let t of[-1,1])i.at(0,0,.03,0,0,t*.35,e=>e.box(.03,.28,.03,0,-.16,0,.01));i.paint(Ii,1);for(let t of[-1,1])i.at(0,0,.03,0,0,-t*.2,e=>e.box(.035,.12,.03,t*.012,.07,0,.012))}],chute:["roof",i=>{i.paint("#c8402a",.2).box(.3,.24,.18,0,.12,0,.06,3),i.paint("#f2efe6",.1).sheet((t,e)=>[.02+t*.3+e*.08,.2-e*.34+.03*Math.sin(t*9),.11+.03*Math.sin(e*5+t*4)],8,6,t=>Math.floor(t*5)%2?te("#f2efe6"):te("#e0562a"))}],candles:["roof",i=>{for(let t=0;t<4;t++){let e=(t-1.5)*.085;i.paint(["#e33","#36c","#fc3","#3a5"][t],.4).at(e,0,0,0,0,-(t-1.5)*.08,n=>{n.cyl(.032,.28,0,0,0,.032,10),n.paint("#fff",.3).cyl(.033,.03,0,.12,0,.033,10),n.paint("#ffb03a").glow(1).ball(.016,0,.3,0,1,1.5,1,6).glow(0)})}}],moots:["under",i=>{for(let t of[-1,1]){i.paint("#e8ecf0",.7).box(.13,.2,.15,t*.1,-.12,0,.045,3).box(.13,.09,.24,t*.1,-.2,.05,.04,3),i.paint("#3ad0e8",.6).box(.135,.03,.155,t*.1,-.08,0,.012),i.paint("#8a5ac8",.5).box(.14,.04,.25,t*.1,-.25,.05,.015),i.paint(Ii,.9);for(let e=0;e<3;e++)i.at(t*.1,-.29-e*.03,.04,Be/2,0,0,n=>n.torus(.05,.01,14,5))}}],dumbbell:["front",i=>{i.paint(Ii,1).at(-.13,0,.05,0,0,-Be/2,t=>t.cyl(.016,.26,0,0,0));for(let t of[-1,1])i.paint("#22222a",.4).at(t*.13,0,.05,0,0,Be/2,e=>e.cyl(.085,.06,0,-.03,0,.085,8))}],balloon:["roof",i=>{i.paint("#ddd",.2).tube([[0,0,0],[.03,.3,0],[0,.55,0]],.004,4),i.paint("#e0301e",.95).ball(.17,0,.75,0,1,1.18,1,18)}],feather:["front",i=>{i.paint("#f8f4ea",.2).at(0,0,.04,0,0,.5,t=>{t.sheet((e,n)=>{let s=.055*Math.sin(Math.min(1,n*1.08)*Be)**.7;return[(e-.5)*2*s+.03*n*n,n*.36-.1,.01*Math.sin(e*Be)]},6,10,(e,n)=>At("#f8f4ea",.86+.14*Math.sin(n*60))),t.paint("#c8b48a",.4).tube([[0,-.2,0],[0,.05,.008],[.025,.24,.008]],.006,5)})}],anvil:["under",i=>{i.paint("#ddd",.4).tube([[0,0,0],[0,-.12,0]],.012,5),i.paint("#3a3d42",.7).box(.3,.09,.15,0,-.17,0,.015).box(.12,.09,.1,0,-.25,0,.012).box(.2,.06,.15,0,-.32,0,.012),i.at(.14,-.17,0,0,0,-Be/2,t=>t.lathe([[.045,0],[0,.13]],{seg:10}))}],spring:["under",i=>{i.paint("#dfe4ea",.3).box(.42,.09,.24,0,-.05,0,.02),i.paint(Ii,.9);for(let t of[-.14,0,.14]){let e=[];for(let n=0;n<20;n++)e.push([t+.04*Math.cos(n*1.1),-.1-n*.009,.04*Math.sin(n*1.1)]);i.tube(e,.009,5)}}],bunk:["roof",i=>{i.paint("#8a5a34",.4);for(let t of[-.2,.2])i.box(.03,.42,.03,t,.21,.07,.008).box(.03,.42,.03,t,.21,-.07,.008);for(let t of[.08,.28])i.paint("#8a5a34",.4).box(.42,.03,.18,0,t,0,.008),i.paint(t>.2?"#4a7ab0":"#c8503a",.1).box(.38,.045,.17,0,t+.035,0,.018),i.paint("#f4f0e6",.1).box(.08,.04,.12,-.14,t+.07,0,.018)}],shoehorn:["front",i=>{i.paint(fs,.95).at(0,-.02,.04,0,0,.25,t=>{t.sheet((e,n)=>{let s=(e-.5)*2,a=.03+.03*n;return[s*a,n*-.24+.08,.02-s*s*.028]},6,8),t.at(0,.11,.01,e=>e.torus(.025,.008,12,5))})}],hbell:["roof",i=>{i.paint("#2a2a2e",.5).cyl(.13,.03,0,0,0,.13,22),i.paint(fs,1).at(0,.03,0,t=>t.lathe([[.12,0],[.115,.05],[.07,.1],[0,.115]],{seg:24})),i.cyl(.012,.04,0,.14,0).ball(.022,0,.185,0,1,.6,1)}],shoes:["roof",i=>{for(let t of[-1,1])i.paint("#2a1814",.9).box(.11,.09,.26,t*.08,.16,.02,.04,3),i.paint("#8a5a34",.4).box(.105,.12,.1,t*.08,.06,-.06,.01).box(.105,.09,.12,t*.08,.045,.08,.01)}],trap:["under",i=>{i.paint("#8a5a34",.3).at(-.2,-.02,0,0,0,-1,t=>t.box(.4,.035,.3,.2,0,0,.008)),i.paint(fs,.9).box(.06,.04,.08,-.2,-.02,0,.01),i.paint(_c,.1).box(.4,.01,.3,.02,0,0,.002)}],bear:["roof",i=>{let t="#8a5a34";i.paint(t,.1).ball(.15,0,.15,0,1,1.05,.9,14).ball(.115,0,.36,.01,1.05,.95,.95,14);for(let e of[-1,1])i.paint(t,.1).ball(.042,e*.09,.45,0,1,1,.6).ball(.05,e*.15,.26,.02,.8,1.7,.8).ball(.06,e*.09,.05,.09,1,.8,1.3),i.paint("#111",1).ball(.013,e*.038,.385,.11);i.paint("#d8b48a",.1).ball(.05,0,.335,.095,1.1,.85,.8),i.paint("#111",.9).ball(.018,0,.352,.137,1.2,.8,.8),i.paint("#f2b71c",.7).at(0,.43,0,e=>e.lathe([[.13,0],[.11,.06],[.05,.1],[0,.105]],{seg:16})).box(.16,.012,.06,0,.435,.12,.005)}],mirror:["front",i=>{i.paint(fs,.9).at(0,-.02,.03,t=>t.torus(.13,.022,26,7)),i.paint("#dfeef2",1).at(0,-.02,.025,Be/2,0,0,t=>t.cyl(.125,.012,0,-.006,0,.125,24))}],whoopee:["roof",i=>{i.paint("#e8606a",.6).ball(.16,0,.07,0,1,.42,1,18),i.box(.07,.025,.12,0,.06,.18,.01)}],wetfloor:["roof",i=>{i.paint("#f2c81e",.5);for(let t of[-1,1])i.at(0,.36,0,t*.24,0,0,e=>e.cut([[-.13,-.37],[.13,-.37],[.07,0],[-.07,0]],.014));i.paint(_c,.3).at(0,.2,.065,-.24,0,0,t=>t.cut([[-.05,-.05],[.05,-.05],[0,.045]],.01))}],doorstop:["under",i=>{i.paint("#6a4a2a",.4).cut([[-.17,-.12],[.17,-.12],[.17,-.02]],.12),i.paint("#ddd",.4).tube([[.14,0,0],[.14,-.05,0]],.006,4)}],recorder:["roof",i=>{i.paint("#f0662a",.6).box(.34,.2,.2,0,.12,0,.025),i.paint("#f7f2e8",.4).box(.345,.03,.205,0,.16,0,.005).box(.345,.03,.205,0,.08,0,.005),i.paint(Ii,.9).at(.14,.24,0,0,0,Be/2,t=>t.cyl(.045,.24,0,0,0,.045,12))}],jar:["roof",i=>{i.paint("#cfe6ea",1).at(0,0,0,t=>t.lathe([[0,0],[.12,0],[.125,.03],[.125,.2],[.095,.25],[.095,.29],[0,.29]],{seg:18,tint:e=>e<.17?te("#b8703a"):te("#dff0f4")})),i.paint(Ii,.9).cyl(.1,.03,0,.285,0,.1,18)}],tips:["roof",i=>{i.paint("#dfeef2",1).at(0,0,0,t=>t.lathe([[0,0],[.1,0],[.13,.3],[.12,.3],[0,.04]],{seg:18})),i.paint("#5aa05a",.2);for(let t=0;t<4;t++)i.at((t-1.5)*.04,.27,t%2*.04,.2*t-.3,t,.4*(t-1.5),e=>e.box(.09,.17,.006,0,.03,0,.002));i.paint("#fff",.2).box(.13,.08,.01,0,.13,.118,.004),i.paint("#c33",.2).box(.09,.016,.012,0,.13,.12,.002)}],dice:["under",i=>{for(let t of[-1,1])i.paint("#fff",.2).tube([[0,0,0],[t*.07,-.12,0]],.005,4),i.at(t*.085,-.2-(t>0?.05:0),0,.3,t*.4,t*.25,e=>{e.paint("#e8407a",.05).box(.13,.13,.13,0,0,0,.03),e.paint("#fff",.1);for(let[n,s]of[[-.035,.035],[.035,-.035],[0,0]])e.ball(.014,n,s,.066,1,1,.4,7)})}],disco:["under",i=>{i.paint(Ii,.9).tube([[0,0,0],[0,-.08,0]],.006,4),i.ball(.14,0,-.21,0,1,1,1,18,(t,e,n)=>{let s=Math.floor(Math.atan2(t,n)*5),a=Math.floor(e*7),r=Math.sin(s*12.9+a*78.2)*43758.5,o=r-Math.floor(r);return o>.8?[1,1,1]:At("#b8c4d4",.45+.7*o)})}],hairshirt:["front",i=>{i.paint("#8a6a44",.05).cut([[-.09,-.2],[.09,-.2],[.09,0],[.17,-.05],[.2,.02],[.08,.1],[.03,.08],[-.03,.08],[-.08,.1],[-.2,.02],[-.17,-.05],[-.09,0]],.03,.03);for(let t=0;t<26;t++){let e=-.08+t%6*.032,n=-.18+Math.floor(t/6)*.055;i.paint(t%2?"#5a4024":"#a8845a",.05).tube([[e,n,.045],[e+.012,n-.025,.065]],.004,3)}}],axe:["front",i=>{i.at(0,0,.04,0,0,.9,t=>{t.paint("#c8302a",.4).box(.03,.42,.03,0,0,0,.01),t.paint(Ii,1).cut([[.01,.1],[.12,.06],[.13,.2],[.01,.17]],.03),t.paint("#c8302a",.5).box(.07,.07,.035,-.02,.135,0,.01)})}],photo:["front",i=>{i.paint("#7a4a28",.5).box(.3,.24,.02,0,0,.02,.008),i.paint("#cfd8c8",.3).box(.24,.18,.024,0,0,.02,.003);for(let[t,e,n]of[[-.07,"#a8584a",1],[0,"#4a6a8a",1.12],[.065,"#c8a04a",.75]])i.paint(e,.2).box(.05,.08*n,.01,t,-.05,.035,.01),i.paint("#e8b894",.3).ball(.024,t,-.05+.06*n,.036,1,1,.4,8)}],coupon:["front",i=>{i.paint("#f2e27a",.1).at(0,0,.03,0,0,.12,t=>{t.box(.3,.15,.006,0,0,0,.002),t.paint("#c33",.2).box(.1,.07,.008,-.07,0,0,.002).box(.09,.012,.008,.07,.03,0,.002).box(.09,.012,.008,.07,0,0,.002).box(.06,.012,.008,.055,-.03,0,.002)})}],fork:["front",i=>{i.at(0,0,.04,0,0,-.5,t=>{t.paint("#8a2a1a",.5).tube([[0,-.24,0],[0,.08,0]],.013,6),t.paint("#3a3a40",.8).box(.16,.02,.02,0,.08,0,.006);for(let e of[-.07,0,.07])t.at(e,.08,0,n=>n.lathe([[.011,0],[.011,.1],[0,.15]],{seg:6}))})}],halo:["roof",i=>{i.paint("#ffe9a0",.8).glow(.85).at(0,.2,0,Be/2-.35,.2,0,t=>t.torus(.16,.022,26,7,rd*.93)).glow(0),i.paint(Ii,.8).tube([[0,0,0],[0,.18,-.13]],.006,4)}],trophy:["roof",i=>{i.paint("#5a3a20",.5).box(.16,.08,.16,0,.04,0,.012),i.paint("#e8b53a",1).at(0,.08,0,t=>t.lathe([[.05,0],[.018,.03],[.018,.08],[.08,.13],[.1,.26],[.09,.26],[0,.15]],{seg:18}));for(let t of[-1,1])i.at(t*.1,.27,0,e=>e.torus(.04,.01,12,5))}],radio:["roof",i=>{i.paint("#c8503a",.4).box(.34,.2,.1,0,.1,0,.03,3),i.paint("#2a1a14",.2).at(-.08,.1,.05,Be/2,0,0,t=>t.cyl(.065,.01,0,0,0,.065,18)),i.paint("#f2e6c8",.5).box(.12,.05,.01,.08,.13,.05,.004),i.paint(fs,.9).at(.08,.06,.05,Be/2,0,0,t=>t.cyl(.02,.02,0,0,0)),i.paint(Ii,1).tube([[.13,.2,-.03],[.24,.46,-.05]],.005,4)}],watch:["front",i=>{i.paint("#e8b53a",1).at(0,-.06,.04,Be/2,0,0,t=>t.cyl(.095,.03,0,-.015,0,.095,24)),i.paint("#fbf6ea",.5).at(0,-.06,.056,Be/2,0,0,t=>t.cyl(.078,.006,0,0,0,.078,22)),i.paint(_c,.3).box(.008,.055,.004,0,-.035,.064,.001).box(.04,.008,.004,.018,-.06,.064,.001),i.paint("#e8b53a",1).at(0,.055,.04,t=>t.torus(.02,.007,12,5));for(let t=0;t<6;t++)i.at(.02+t*.03,.08+.02*Math.sin(t),.04,e=>e.torus(.014,.005,8,4))}],pacemaker:["front",i=>{i.paint("#c9d0d6",1).at(0,0,.04,t=>{t.ball(.1,0,0,0,1.15,1,.3,18)}),i.paint("#e33").glow(.7).ball(.02,.03,.02,.072).glow(0),i.paint("#8a9ad0",.4).tube([[.02,.09,.04],[.1,.16,.04],[.18,.05,.05],[.16,-.12,.04]],.008,5)}],screen:["front",i=>{i.paint("#5a3418",.4).box(.24,.32,.03,0,-.02,.02,.01),i.paint("#1a0f0a",.1).box(.18,.24,.032,0,-.03,.021,.003),i.paint("#8a5a34",.4);for(let t=-5;t<6;t++)i.at(t*.034,-.03,.042,0,0,.785,e=>e.box(.008,Math.max(.02,.24-Math.abs(t)*.045),.006,0,0,0,.001,1)),i.at(t*.034,-.03,.04,0,0,-.785,e=>e.box(.008,Math.max(.02,.24-Math.abs(t)*.045),.006,0,0,0,.001,1))}],tissues:["roof",i=>{i.paint("#8ac0d8",.2).box(.28,.12,.17,0,.06,0,.012),i.paint("#fff",.05).sheet((t,e)=>{let n=t*rd;return[Math.sin(n)*(.03+e*.06),.12+e*.14+.02*Math.sin(n*3)*e,Math.cos(n)*(.02+e*.03)]},16,4)}],ouija:["front",i=>{i.paint("#c89a5a",.4).box(.36,.23,.018,0,0,.02,.012),i.paint("#3a2010",.2);for(let t=0;t<11;t++){let e=Be*(.15+.7*t/10);i.box(.012,.022,.02,Math.cos(e)*.14,Math.sin(e)*.09-.03,.022,.002,1)}i.paint("#f2e2c0",.5).at(.03,-.04,.035,0,0,.4,t=>t.cut([[-.04,-.03],[.04,-.03],[0,.06]],.012))}],scale:["under",i=>{i.paint("#e8a0b0",.4).box(.32,.06,.28,0,-.05,0,.025),i.paint("#fff",.5).at(0,-.05,.135,t=>t.box(.12,.035,.02,0,0,0,.004)),i.paint("#c33",.4).box(.006,.03,.022,.02,-.05,.137,.001,1)}],bone:["front",i=>{i.paint("#e2b77a",.2).at(0,0,.04,0,0,.35,t=>{t.box(.2,.065,.045,0,0,0,.02);for(let e of[-1,1])for(let n of[-1,1])t.ball(.048,e*.115,n*.034,0,1,1,.55)})}],suitcase:["roof",i=>{i.paint("#3a5a4a",.4).box(.36,.25,.14,0,.13,0,.03,3),i.paint("#c8a05a",.3).box(.03,.255,.146,-.11,.13,0,.004).box(.03,.255,.146,.11,.13,0,.004),i.paint("#2a1a10",.4).at(0,.26,0,t=>t.torus(.045,.012,12,5,Be))}],paw:["front",i=>{i.paint("#4a3426",.1).tube([[0,-.14,.03],[0,0,.04]],.042,8),i.ball(.052,0,.02,.045,1.1,1,.7),i.paint("#3a2820",.2).tube([[0,.04,.05],[0,.11,.05],[0,.15,.06]],.015,5);for(let t of[-.045,-.02,.028,.05])i.tube([[t,.04,.05],[t*1.1,.075,.08],[t,.045,.095]],.014,5);i.paint("#c8a05a",.7).at(0,-.13,.03,Be/2,0,0,t=>t.torus(.045,.01,14,5))}],purse:["under",i=>{i.paint("#ddd",.2).tube([[-.08,-.1,0],[0,0,0],[.08,-.1,0]],.008,5),i.paint("#6a2a3a",.6).box(.26,.18,.12,0,-.18,0,.05,3),i.paint(fs,.9).box(.2,.018,.05,0,-.095,0,.006).ball(.016,-.012,-.08,0).ball(.016,.012,-.08,0)}],moon:["under",i=>{i.paint("#ddd",.2).tube([[0,0,0],[0,-.06,0]],.006,4),i.paint("#ece8d8",.1).glow(.75).ball(.2,0,-.26,0,1,1,1,20,(t,e,n)=>{let s=1;for(let[a,r,o,l]of[[.4,.3,.85,.3],[-.5,.1,.8,.22],[.1,-.6,.75,.26],[-.2,.7,.65,.18]])(t-a)**2+(e-r)**2+(n-o)**2<l*l&&(s=.8);return At("#ece8d8",s)}).glow(0)}]},wc=Object.fromEntries(Object.entries(Mc).map(([i,t])=>[i,t[0]]));function Sc(i){let t=new vn;return(Mc[i]||Mc.suitcase)[1](t),t.build()}var tr=i=>new wi({glslVersion:Vi,transparent:!0,depthWrite:!1,...i});function od(){let i=tr({transparent:!1,depthWrite:!1,depthTest:!1,uniforms:{uT:{value:0},uHi:{value:1},uLo:{value:-1},uDim:{value:1},uDawn:{value:0},uNight:{value:0}},vertexShader:"precision highp float; in vec3 position; uniform mat4 projectionMatrix, modelViewMatrix; out vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",fragmentShader:`precision highp float; in vec2 v; out vec4 o; uniform float uT, uHi, uLo, uDim, uDawn, uNight;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float a = 0., s = .5; for (int i = 0; i < 4; i++) { a += s * n(p); p = p * 2.03 + 7.1; s *= .5; } return a; }
      void main(){
        float up = v.y / ${le.toFixed(1)};
        vec3 c = mix(vec3(.030,.034,.062), vec3(.16,.15,.30), smoothstep(-.3, 2.4, up));
        c = mix(c, vec3(.62,.42,.46), smoothstep(1.4, 4.6, up)); c = mix(c, vec3(.98,.80,.58), smoothstep(3.6, 7.4, up));
        c = mix(c, vec3(.045,.018,.020), smoothstep(.2, -1.4, up)); c = mix(c, vec3(.30,.055,.020), smoothstep(-1.2, -5.2, up)); c = mix(c, vec3(.95,.30,.06), smoothstep(-4.4, -8.6, up));
        float cl = fbm(vec2(v.x * .28 + uT * .012, v.y * .62)); float k = smoothstep(.9, 3., up);
        c = mix(c, mix(vec3(.95,.74,.62), vec3(1.,.95,.86), cl), k * smoothstep(.47, .78, cl) * .62);
        vec2 sc = v * 2.6; vec2 si = floor(sc); float sh = h(si); vec2 sp = vec2(h(si + 5.), h(si + 9.)) * .7 + .15; float st = step(.62, sh) * smoothstep(.055 * sh, 0., length(fract(sc) - sp)) * max(smoothstep(3.4, 1., up), uNight * (1. - uDawn)) * smoothstep(-.6, .4, up);
        // the last night, it's actually night. And then it's actually morning
        vec3 ni = mix(vec3(.050,.028,.070), vec3(.014,.018,.062), smoothstep(-1., 8.5, up)) + vec3(.07,.06,.16) * smoothstep(.5, .9, cl) * .5; vec3 mo = mix(mix(vec3(.96,.45,.26), vec3(.98,.66,.46), smoothstep(-6., 1., up)), vec3(.38,.46,.78), smoothstep(1., 9.5, up)); mo = mix(mo, vec3(1.,.80,.68), smoothstep(.48, .80, cl) * .55);
        c = mix(c, mix(ni, mo, uDawn), uNight * smoothstep(-9., 1., up + 8. * uDawn));
        c += st * (.55 + .45 * sin(uT * 2. + sh * 90.));
        float sm = fbm(vec2(v.x * .5, v.y * .45 - uT * .16)); c += vec3(.6,.13,.02) * smoothstep(-.8, -4., up) * smoothstep(.5, .85, sm) * .7;
        vec2 g = vec2(v.x * 1.7 + sin(v.y * 1.3 + uT) * .25, v.y * 1.7 - uT * .8); float e = h(floor(g)); vec2 q = fract(g) - .5; c += vec3(1.,.42,.1) * step(.93, e) * smoothstep(.085, .0, length(q - (vec2(h(floor(g)+3.), e) - .5) * .5)) * smoothstep(-.9, -2.2, up);
        o = vec4(sqrt(c * uDim), 1.);
      }`}),t=new Mi(90,90,1,1),e=new ye(t,i);return e.position.z=-3.4,e.renderOrder=-10,e.frustumCulled=!1,e}function ld(){let a=[],r=[],o=[],l=[[-.71,-.02]];for(let y=0;y<=22;y++){let m=Math.PI-Math.PI*y/22;l.push([.71*Math.cos(m),2.2-.71+.71*Math.sin(m)])}l.push([.71,-.02]);let h=[0];for(let y=1;y<=26;y++)h.push(-70*Math.pow(y/26,1.7));h.forEach((y,m)=>l.forEach(([g,M],E)=>{a.push(g,M,y),r.push(E/(l.length-1),-y)}));let c=l.length;for(let y=0;y+1<h.length;y++)for(let m=0;m<c;m++){let g=y*c+m,M=y*c+(m+1)%c;o.push(g,g+c,M+c,g,M+c,M)}let f=(h.length-1)*c;for(let y=1;y+1<c;y++)o.push(f,f+y,f+y+1);let d=new ii;d.setAttribute("position",new ti(a,3)),d.setAttribute("uv",new ti(r,2)),d.setIndex(o);let p=tr({transparent:!1,depthWrite:!0,side:Si,uniforms:{uT:{value:0},uDeep:{value:0}},vertexShader:"precision highp float; in vec3 position; in vec2 uv; uniform mat4 projectionMatrix, modelViewMatrix; out vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",fragmentShader:`precision highp float; in vec2 v; out vec4 o; uniform float uT, uDeep; void main(){
      float d = v.y, f = 1. - exp(-d * mix(.34, .052, uDeep));
      float rib = smoothstep(.12, .0, abs(fract(d * .25) - .5) * 4.) * .5; float edge = smoothstep(.0, .03, v.x) * smoothstep(1., .97, v.x);
      vec3 near = mix(vec3(.55,.38,.20), vec3(.98,.80,.52), .5 + .5 * sin(v.x * 3.14)) * (1. - rib * .55 * (1. - f));
      vec3 c = mix(near, vec3(1.12,1.06,.94), f) * (.97 + .03 * sin(uT * 1.7 + d));
      o = vec4(min(c, vec3(1.)), 1.); }`}),u=new ye(d,p);return u.position.set(5.55,0,-2.6),u.frustumCulled=!1,u.renderOrder=-5,u}var vl=class{constructor(t=48){let e=new ss,n=new Mi(1,1);e.index=n.index,e.setAttribute("position",n.attributes.position),this.a=new Float32Array(t*4),this.c=new Float32Array(t*4),e.setAttribute("aP",this.ap=new gn(this.a,4).setUsage(ls)),e.setAttribute("aC",this.ac=new gn(this.c,4).setUsage(ls)),this.g=e,this.n=0,this.max=t,this.mesh=new ye(e,tr({blending:Na,depthTest:!0,vertexShader:"precision highp float; in vec3 position; in vec4 aP, aC; uniform mat4 projectionMatrix, viewMatrix; out vec2 v; out vec4 c; void main(){ v = position.xy * 2.; c = aC; gl_Position = projectionMatrix * viewMatrix * vec4(aP.xyz + vec3(position.xy * aP.w * vec2(1., aC.a < 0. ? -aC.a : 1.), 0.), 1.); }",fragmentShader:"precision highp float; in vec2 v; in vec4 c; out vec4 o; void main(){ float d = max(0., 1. - length(v)); o = vec4(c.rgb * d * d * d, 0.); }"})),this.mesh.frustumCulled=!1,this.mesh.renderOrder=6}begin(){this.n=0}add(t,e,n,s,a,r,o,l=1){if(this.n>=this.max)return;let h=this.n++*4;this.a[h]=t,this.a[h+1]=e,this.a[h+2]=n,this.a[h+3]=s,this.c[h]=a*l,this.c[h+1]=r*l,this.c[h+2]=o*l,this.c[h+3]=1}end(){this.g.instanceCount=this.n,this.ap.needsUpdate=this.ac.needsUpdate=!0,this.mesh.visible=this.n>0}},_l=class{constructor(t=420){this.max=t,this.i=0,this.p=Array.from({length:t},()=>({life:0}));let e=new ss,n=new Mi(1,1);e.index=n.index,e.setAttribute("position",n.attributes.position),this.a=new Float32Array(t*4),this.c=new Float32Array(t*4),this.s=new Float32Array(t*4);for(let[s,a]of[["aP",this.a],["aC",this.c],["aS",this.s]])e.setAttribute(s,new gn(a,4).setUsage(ls));this.g=e,this.mesh=new ye(e,tr({blending:Ua,blendSrc:Oa,blendDst:Vs,vertexShader:"precision highp float; in vec3 position; in vec4 aP, aC, aS; uniform mat4 projectionMatrix, viewMatrix; out vec2 v; out vec4 c; flat out float k; void main(){ v = position.xy * 2.; c = aC; k = aS.w; float s = sin(aP.w), q = cos(aP.w); vec2 p = position.xy * aS.xy; p = vec2(p.x * q - p.y * s, p.x * s + p.y * q); gl_Position = projectionMatrix * viewMatrix * vec4(aP.xyz + vec3(p, 0.), 1.); }",fragmentShader:"precision highp float; in vec2 v; in vec4 c; flat in float k; out vec4 o; void main(){ float a; if (k < .5) { float d = max(0., 1. - length(v)); a = d * d; o = vec4(c.rgb * a * c.a, a * c.a * .12); } else if (k < 1.5) { a = c.a; o = vec4(c.rgb * a, a); } else if (k < 2.5) { float d = length(v); a = smoothstep(1., .55, d) * c.a; o = vec4(c.rgb * a, a * .9); } else { float d = length(v); a = smoothstep(1., .9, d) * c.a; float e = smoothstep(.78, .62, d); o = vec4(c.rgb * (.62 + .38 * e) * a, a); } }"})),this.mesh.frustumCulled=!1,this.mesh.renderOrder=8}put(t){let e=this.p[this.i=(this.i+1)%this.max];return Object.assign(e,{x:0,y:0,z:.1,vx:0,vy:0,g:0,drag:0,life:1,t:0,size:.06,w:1,rot:0,vr:0,r:1,gg:1,b:1,a:1,kind:0,grow:0,sway:0,lift:0},t),e.max=e.life,e}step(t,e){let n=0;for(let s of this.p){if(s.life<=0||(s.life-=t,s.t+=t,s.life<=0))continue;s.vy-=s.g*t;let a=Math.exp(-s.drag*t);s.vx*=a,s.vy*=a,s.x+=(s.vx+(s.sway?Math.sin(s.t*5+s.rot)*s.sway:0))*t,s.y+=s.vy*t+(s.lift?e:0),s.rot+=s.vr*t,s.size+=s.grow*t;let r=Math.min(1,s.life/s.max*2.2),o=n++*4;this.a[o]=s.x,this.a[o+1]=s.y,this.a[o+2]=s.z,this.a[o+3]=s.rot,this.c[o]=s.r,this.c[o+1]=s.gg,this.c[o+2]=s.b,this.c[o+3]=s.a*r,this.s[o]=s.size*s.w*(s.kind===1||s.kind===3?Math.abs(Math.cos(s.t*7+s.rot))*.8+.2:1),this.s[o+1]=s.size,this.s[o+3]=s.kind}this.g.instanceCount=n;for(let s of["aP","aC","aS"])this.g.attributes[s].needsUpdate=!0;this.mesh.visible=n>0}},Ml=class{constructor(t=64){let s=document.createElement("canvas");s.width=s.height=512,this.cell=new Map;let a=s.getContext("2d"),r=0,o=(f,d,p)=>{let u=r%4*128,y=Math.floor(r/4)*128;this.cell.set(f,r++),a.save(),a.translate(u+128/2,y+128/2);let m=p>0,g=p<0,M=m?"#8a5a08":g?"#fff1e0":"#4a4640";if(a.fillStyle="rgba(0,0,0,.5)",Tc(a,-47,-50,98,108,20),a.fill(),a.fillStyle=m?"#ffefc2":g?"#d5271a":"#e9e6df",Tc(a,-50,-55,98,108,20),a.fill(),a.strokeStyle=m?"#e0a63c":g?"#ff8a6a":"#b8b2a6",a.lineWidth=5,Tc(a,-46,-51,90,100,16),a.stroke(),a.fillStyle=M,a.translate(-1,-1),p){let E=m?1:-1,b=d?m?-33:34:0,w=d?.82:1.7;a.beginPath(),a.moveTo(0,b-13*E*w),a.lineTo(26*w,b+11*E*w),a.lineTo(-26*w,b+11*E*w),a.closePath(),a.fill()}d&&(a.font=`${p?74:80}px "Limelight"`,a.textAlign="center",a.textBaseline="middle",a.fillText(d,0,m?17:g?-10:5)),a.restore()};for(let f=1;f<=6;f++)o(f,String(f),1);for(let f=1;f<=6;f++)o(-f,String(f),-1);o(99,"",1),o("?","?",0),o("!","!",0);let l=new is(s);l.colorSpace=si,l.generateMipmaps=!0,l.minFilter=bn,l.anisotropy=2,this.tex=l;let h=new ss,c=new Mi(1,1);h.index=c.index,h.setAttribute("position",c.attributes.position),h.setAttribute("uv",c.attributes.uv),this.a=new Float32Array(t*4),this.s=new Float32Array(t*4),this.max=t,h.setAttribute("aP",new gn(this.a,4).setUsage(ls)),h.setAttribute("aS",new gn(this.s,4).setUsage(ls)),this.g=h,this.n=0,this.mesh=new ye(h,tr({depthTest:!1,uniforms:{t:{value:l}},blending:Ua,blendSrc:Oa,blendDst:Vs,vertexShader:"precision highp float; in vec3 position; in vec2 uv; in vec4 aP, aS; uniform mat4 projectionMatrix, viewMatrix; out vec2 v; out float a; void main(){ float c = aP.w; v = (vec2(mod(c, 4.), 3. - floor(c / 4.)) + uv) / 4.; a = aS.z; float s = sin(aS.y), q = cos(aS.y); vec2 p = position.xy * aS.x; p = vec2(p.x * q - p.y * s, p.x * s + p.y * q); gl_Position = projectionMatrix * viewMatrix * vec4(aP.xyz + vec3(p, 0.), 1.); }",fragmentShader:"precision highp float; in vec2 v; in float a; uniform sampler2D t; out vec4 o; void main(){ vec4 c = texture(t, v); o = vec4(c.rgb * c.a * a, c.a * a); }"})),this.mesh.frustumCulled=!1,this.mesh.renderOrder=9}begin(){this.n=0}add(t,e,n,s,a,r,o){if(this.n>=this.max)return;let l=this.cell.get(t)??this.cell.get("?"),h=this.n++*4;this.a[h]=e,this.a[h+1]=n,this.a[h+2]=s,this.a[h+3]=l,this.s[h]=a,this.s[h+1]=r,this.s[h+2]=o}end(){this.g.instanceCount=this.n,this.g.attributes.aP.needsUpdate=this.g.attributes.aS.needsUpdate=!0,this.mesh.visible=this.n>0}};function Tc(i,t,e,n,s,a){i.beginPath(),i.moveTo(t+a,e),i.arcTo(t+n,e,t+n,e+s,a),i.arcTo(t+n,e+s,t,e+s,a),i.arcTo(t,e+s,t,e,a),i.arcTo(t,e,t+n,e,a),i.closePath()}var Mx=Math.PI*2,Ci=1.45,wx=2.6,Sx={0:"lobby",1:"h1",2:"h2",3:"h3",4:"h4",5:"h5",6:"h6","-1":"d1","-2":"d2","-3":"d3","-4":"d4","-5":"d5","-6":"d6"},hd={0:{up:[.5,.47,.38],dn:[.09,.12,.11],key:[.95,.78,.52]},1:{up:[.74,.64,.55],dn:[.27,.21,.18],key:[.95,.8,.66]},2:{up:[.8,.62,.6],dn:[.31,.21,.2],key:[1,.78,.72]},3:{up:[.68,.8,.9],dn:[.22,.33,.13],key:[1.15,1.03,.8],dir:[-.4,.8,.5]},4:{up:[.76,.65,.5],dn:[.25,.19,.13],key:[1,.84,.6]},5:{up:[.7,.63,.52],dn:[.24,.18,.12],key:[1.1,.88,.6],dir:[-.4,.7,.6]},6:{up:[.34,.32,.58],dn:[.13,.11,.22],key:[.95,.7,.44]},"-1":{up:[.54,.53,.42],dn:[.14,.11,.08],key:[.7,.67,.52]},"-2":{up:[.45,.54,.47],dn:[.11,.13,.11],key:[.6,.68,.58]},"-3":{up:[.46,.37,.33],dn:[.22,.11,.07],key:[.92,.66,.48]},"-4":{up:[.55,.33,.55],dn:[.11,.13,.2],key:[.98,.7,.64]},"-5":{up:[.48,.31,.22],dn:[.12,.06,.04],key:[1,.66,.42]},"-6":{up:[.56,.4,.27],dn:[.13,.08,.05],key:[.95,.65,.38]},limbo:{up:[.42,.52,.5],dn:[.28,.18,.1],key:[1,.7,.48]},closet:{up:[.4,.42,.48],dn:[.1,.1,.11],key:[.82,.86,.95],dir:[-.3,.7,.6]}},qi={};for(let i in hd)qi[i]=hn(hd[i]);var Fn=hn({up:[.64,.47,.35],dn:[.22,.09,.07],key:[1.02,.78,.52],dir:[.15,.75,.65]}),cd=hn({up:[.26,.2,.18],dn:[.42,.14,.05],key:[.62,.4,.28],dir:[.2,.3,.9]}),Tx=hn({up:[.05,.02,.01],dn:[.5,.16,.05],key:[.2,.09,.04],dir:[.1,.3,.9],tint:[.42,.3,.26]}),er=hn({up:[.6,.5,.42],dn:[.2,.12,.1],key:[.9,.7,.5]}),Vt=(i,t,e,n)=>i+(t-i)*(1-Math.exp(-e*n)),Ec=(i,t,e)=>(e=Math.max(0,Math.min(1,(e-i)/(t-i))),e*e*(3-2*e)),ud=(i,t,e,n,s)=>{for(let a=Math.max(1,Math.ceil(s/.009)),r=s/a;a-- >0;)i.v+=((t-i.x)*e-i.v*n)*r,i.x+=i.v*r;return i.x},wl=class{constructor(t,e){this.st=new pl(t),this.hud=e,this.scene=this.st.scene,this.rooms=new Map,this.figs=new Map,this.t=0,this.cam={y:1.25,zoom:1,x:Ae,lead:0},this.sag={x:0,v:0},this.sway={x:0,v:0},this.needle={x:0,v:0},this.lamp=1,this.shake=0,this.flash=0,this.dark=0,this.title=1,this.openT=0,this.wheel=0,this.dawn=0,this.sky=od(),this.scene.add(this.sky),this.tun=ld(),this.scene.add(this.tun),this.glow=new vl(56),this.scene.add(this.glow.mesh),this.bits=new _l(420),this.scene.add(this.bits.mesh),this.tick=new Ml(72),this.scene.add(this.tick.mesh),this.stuff=[],this.counter=[],this.hidden={},this.soon=[],this.beam=null}async load(t,e,n){this.base=t;let s=async l=>{let h=await $s(t,Sx[l]);return h.setY(l*le),h.visible=!1,this.st.r.initTexture(h.material.uniforms.uMap.value),this.rooms.set(l,h),this.scene.add(h),h},[a,r,o]=await Promise.all([$s(t,"lift"),$s(t,"door_l"),$s(t,"door_r"),s(0)]);this.lift=a,this.doors=[r,o];for(let l of[a,r,o])l.material.uniforms.uLiftCol={value:new zt(0,0,0)},this.scene.add(l);for(let l of this.doors)l.renderOrder=4;this.build(),this.st.look(1.28),this.st.r.compile(this.scene,this.st.cam),e?.();for(let l of[1,-1,2,-2,3,-3,4,-4,5,-5,6,-6]){let h=0;for(;h++<4;)try{await s(l);break}catch{await new Promise(f=>setTimeout(f,800*h))}}n?.();for(let[l,h]of[["limbo","limbo"],["closet","moon"]])try{let c=await $s(t,h);c.visible=!1,this.hidden[l]=c,this.scene.add(c)}catch{}}build(){this.needleP=new ri(n=>{n.paint("#8a1a1a",.5).box(.022,.5,.012,0,.25,0,.006),n.paint("#d9a441",.9).ball(.05,0,0,0,1,1,.5,14)},Fn),this.scene.add(this.needleP.mesh),this.cableP=new ri(n=>{n.paint("#7c8288",.8);for(let s of[-.035,.035])n.cyl(.013,1,s,0,0,.013,7,0)},cd),this.scene.add(this.cableP.mesh),this.lever=new ri(n=>{n.paint("#2a2624",.5).tube([[0,0,0],[0,.24,0]],.016,6),n.paint("#d9a441",1).ball(.042,0,.26,0)},Fn),this.scene.add(this.lever.mesh),this.roof=new ri(n=>{n.paint("#efe2c8",.2).box(8.3,.22,2.9,4,.11,-1.25,.03),n.paint("#d9a441",.8).box(8.36,.05,2.94,4,.02,-1.25,.01);for(let s of[.1,2.85])n.paint("#efe2c8",.2).box(.24,1.5,.5,s,.9,-.85,.02);n.paint("#fff6e4",.2).box(3.3,.16,1.2,1.45,1.7,-.85,.03),n.paint("#d9a441",.9);for(let s=0;s<9;s++){let a=Math.PI*(.1+.8*s/8);n.at(1.45,1.78,-.6,0,0,a-Math.PI/2,r=>r.box(.035,s%2?.36:.52,.03,0,(s%2?.36:.52)/2+.1,0,.008))}},er),this.scene.add(this.roof.mesh),this.sheave=new ri(n=>{n.paint("#8a6a34",.9).torus(.42,.05,30,8),n.paint("#5a5f66",.8).torus(.34,.03,26,6);for(let s=0;s<6;s++)n.at(0,0,0,0,0,s*Math.PI/3,a=>a.box(.045,.72,.035,0,0,0,.01));n.paint("#d9a441",.9).ball(.09,0,0,0,1,1,.6)},er),this.scene.add(this.sheave.mesh),this.pit=new ri(n=>{n.paint("#0c0706",.05).box(8.3,.5,2.9,4,-.25,-1.25,.03),n.paint("#8a9096",.8);for(let s of[.75,1.45,2.15]){let a=[];for(let r=0;r<34;r++)a.push([s+.13*Math.cos(r*.9),.02+r*.012,-.85+.13*Math.sin(r*.9)]);n.tube(a,.022,6)}},Tx),this.scene.add(this.pit.mesh),this.op=new ln("o s2 uniform bellhop short:#3a2a20",11,Fn),this.op.z=-.78,this.scene.add(this.op.mesh),this.guy=new ln(Ce.guy.look,5,qi[1]),this.guy.sit=1,this.scene.add(this.guy.mesh),this.moon=new ri(n=>{n.paint("#d8d2c0",.2).tube([[0,.3,0],[0,14,0]],.007,4),n.paint("#ece8d8",.1).glow(.86).ball(.35,0,0,0,1,1,1,30,(s,a,r)=>{let o=1;for(let[l,h,c,f]of[[.4,.3,.85,.3],[-.5,.1,.8,.22],[.1,-.6,.75,.26],[-.2,.7,.65,.18],[.62,-.25,.7,.14],[-.35,-.35,.86,.12]])(s-l)**2+(a-h)**2+(r-c)**2<f*f&&(o=.84);return At("#f0ecdc",o)}).glow(0)},er),this.moon.mesh.visible=!1,this.scene.add(this.moon.mesh),this.moonK=0,new Date().getMonth()===11&&(this.tree=new ri(n=>{n.paint("#5a3a1c",.2).cyl(.05,.3,0,0,0,.05,10),n.paint("#a8241c",.5).at(0,0,0,a=>a.lathe([[0,0],[.17,0],[.2,.17],[.17,.19],[0,.19]],{seg:18}));for(let a=0;a<4;a++){let r=.26+a*.27,o=.47-a*.105;n.paint("#1f5a34",.12).at(0,r,0,0,a*.7,0,l=>l.lathe([[o,0],[o*.93,.03],[o*.32,.32],[0,.42]],{seg:14,tint:(h,c)=>At("#2a6a3c",.72+.34*Math.abs(Math.sin(c*7))+h*.5)}))}let s=["#ff5a4a","#ffd35a","#5ad0ff","#ff8ad0","#8aff9a"];for(let a=0;a<26;a++){let r=a/26,o=a*2.4,l=.46*(1-r)+.05,h=.3+r*1.12;n.paint(s[a%5],.9).glow(.85).ball(.026,Math.sin(o)*l,h,Math.cos(o)*l,1,1,1,7)}n.glow(0),n.paint("#ffd86a",1).glow(.9);for(let a=0;a<5;a++)n.at(0,1.56,0,0,0,a*Mx/5,r=>r.box(.035,.13,.03,0,.06,0,.008));n.glow(0);for(let[a,r,o,l,h,c]of[[-.32,.22,.2,.15,"#c8302a","#ffe9b0"],[.34,.18,.16,.2,"#2a5a9a","#ffffff"],[.12,.34,.14,.1,"#e8c04a","#a8241c"]])n.paint(h,.4).box(o,l,o,a,l/2,r,.012),n.paint(c,.5).box(o*1.02,l*1.02,o*.18,a,l/2,r,.004),n.box(o*.18,l*1.02,o*1.02,a,l/2,r,.004)},qi[0]),this.tree.mesh.position.set(3.42,0,-2.06),this.tree.mesh.scale.setScalar(1.06),this.scene.add(this.tree.mesh));let t=document.createElement("canvas");t.width=640,t.height=60,this.serve=t;let e=this.serveT=new is(t);e.colorSpace=si,e.generateMipmaps=!1,e.minFilter=Pe,this.serveM=new ye(new Mi(1.74,.163),new wi({glslVersion:Vi,uniforms:{t:{value:e}},vertexShader:"precision highp float; in vec3 position; in vec2 uv; uniform mat4 projectionMatrix, modelViewMatrix; out vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",fragmentShader:"precision highp float; in vec2 v; uniform sampler2D t; out vec4 o; void main(){ o = vec4(texture(t, v).rgb, 1.); }"})),this.serveM.position.set(5.55,2.46,-2.38),this.scene.add(this.serveM),this.serveN=0,this.serveK=0}operator(t){this.scene.remove(this.op.mesh),this.op.dispose(),this.op=new ln(t?"m s2 tee:#e8a04a pants:#4a5a7a parted:#a2401e freckles bellhop":"o s2 uniform bellhop short:#3a2a20",11,Fn),this.op.z=-.78,this.scene.add(this.op.mesh)}fig(t){let e=this.figs.get(t.uid);return e||(e=new ln(t.look,js(t.d+""),qi[t.f]||er),e.seen=0,e.uid=t.uid,e.lit=t.f,this.figs.set(t.uid,e),this.scene.add(e.mesh),(t.st==="come"||t.st==="run")&&(e.dir=-.2)),e}dress(t){for(let l of this.stuff)this.scene.remove(l.mesh),l.dispose();this.stuff=[];let e={roof:0,under:0,front:0},n=[.42,2.46,.95,1.95,.42,2.46,.7,2.2],s=[0,0,.62,.62,.5,.5,1,1],a=[.5,2.4,.95,1.95,1.45,.7,2.2],r=[.36,2.54,.36,2.54,.36,2.54,.36,2.54,.7,2.2],o=[2.36,2.36,.62,.62,1.06,1.06,1.5,1.5,2.36,2.36];for(let l of t){let h=wc[l.id]||"roof",c=e[h]++,f=new ri(Sc(l.id),Fn);f.id=l.id,f.pl=h,f.i=c,f.pop=this.t>1&&!this.dressed?.has(l.id)?0:1,f.rk=l,h==="roof"?(f.x=n[c%8],f.y=wx+(c<2?.02:s[c%8]*.85)+Math.floor(c/8)*1.1,f.z=-.35-c%2*.12-Math.floor(c/2)*.12,f.k=.95):h==="under"?(f.x=a[c%7],f.y=-.16-Math.floor(c/7)*.42,f.z=-.3-c%3*.2,f.k=1):(f.x=r[c%10]+Math.floor(c/10)*.2,f.y=o[c%10],f.z=-.05,f.k=.92),this.scene.add(f.mesh),this.stuff.push(f)}this.dressed=new Set(t.map(l=>l.id))}offer(t){for(let e of this.counter)this.scene.remove(e.mesh),e.dispose();this.counter=[],t&&(this.table||(this.table=new ri(e=>{e.paint("#5a3418",.5).box(2.5,.06,.6,0,.62,0,.015),e.paint("#3a2010",.4).box(2.3,.5,.45,0,.36,0,.02),e.paint("#d9a441",.9).box(2.52,.022,.62,0,.6,0,.006),e.box(2.32,.02,.46,0,.13,0,.004);for(let n of[-1,1])for(let s of[-.18,.18])e.paint("#2a2a2e",.6).at(n,.07,s,0,0,Math.PI/2,a=>a.cyl(.07,.05,0,-.025,0,.07,14))},qi[0]),this.scene.add(this.table.mesh),this.tableX=9),t.forEach((e,n)=>{let s=new ri(Sc(e.id),qi[0]);s.o=e,s.pl=wc[e.id],this.scene.add(s.mesh),this.counter.push(s),s.i=n,s.pop=0}))}sync(t,e){this.t+=e;let n=this.t,s=t.lift,a=this.hud,r=this.st,o=t.secret,l=o&&this.hidden[o.id]?o.k*o.k*(3-2*o.k):0;this.split=l,this.splitAt=o?o.base:0;let h=(s.y+s.strain)*(1-l)+(o?(o.base+1)*l:0),c=t.total,f=-.035*Math.max(-1.5,Math.min(6,c))*(s.docked!==null?1:.4);ud(this.sag,f,210,11,e);let d=h*le+this.sag.x,p=s.v*le;this.ly=d;let u=t.phase,y=t.hush;this.title=u==="title"||this.closed?1:Vt(this.title,0,2.6,e),this.title<.002&&(this.title=0);let m=this.title*this.title*(3-2*this.title);this.cam.lead=Vt(this.cam.lead,Math.max(-2.6,Math.min(2.6,p*.085)),4,e);let g=d+1.28+this.cam.lead*(1-m)+(this.camUp||0);if(r.vh>10&&!(t.night?.kind==="door"&&(t.night.stage??0)>=3)){let et=r.vh/this.cam.zoom/2,yt=(t.s.hi+1)*le+3.6,rt=t.s.lo*le-2.9,Dt=rt+et,re=yt-et,Ct=Dt>re?(Dt+re)/2:Math.max(Dt,Math.min(re,g));g+=(Ct-g)*(1-m)*(1-y)*(t.fin?0:1)}this.cam.y=this.t<.1||Math.abs(g-this.cam.y)>20?g:Vt(this.cam.y,g,13,e);let M=t.night?.kind==="door"&&u!=="after"?t.night.stage??0:0,E=r.w<700?1:.55,b=1,w=0,v=0;if(M===3){let et=Math.min(1,t.night.hold_/30);b=1+.34*et*E,w=.2*et,v=-.1*et}else M===4?(b=1+.34*E,w=.2,v=-.1):M===5||M===6?(b=1+.5*E,w=-1.5*E,v=.35):M===7?(b=1+.22*E,w=-.4*E,v=.7):M>=8&&(b=1+.3*E,w=.75*E,v=.55);this.fz=Vt(this.fz??1,b,M===3?2:.9,e),this.finX=Vt(this.finX||0,w,.9,e),this.camUp=Vt(this.camUp||0,v,.9,e);let x=Math.min(r.vw/3,r.vh/5.4),T=1+(x-1)*m,C=1+.42*y*y*(3-2*y)*(r.w<700?1:.6);this.cam.zoom=T*C*this.fz;let R=Ae+(2.7-Ae)*y*(r.w<700?1:.4);this.cam.x=R+(Ci-R)*m+(this.finX||0),this.tour&&this.touring(t,e),this.dawn=Vt(this.dawn,this.tour?.95*Ec(146,186,this.tour.t):0,.9,e),this.shake=Math.max(0,this.shake-e*3.2);let N=this.shake*this.shake*(this.calm??=matchMedia("(prefers-reduced-motion: reduce)").matches?.02:.16);r.look(this.cam.y+Math.sin(n*61)*N,this.cam.x+Math.sin(n*47)*N,this.cam.zoom),this.lamp=Vt(this.lamp,1-0*c,6,e);let z=Math.max(0,Math.min(1,(c-1.6)/3)),L=z>0&&Math.random()<z*.12?.55:1,H=t.express>0?1:0;this.ex=Vt(this.ex||0,H,5,e);let W=On.uLiftCol.value,K=1+y*.5;if(W.setRGB(1.15*K,.8*K,.46*K).multiplyScalar(L*(1-m*.8)*(t.fin?.stage>=10?.6:1)),this.ex>.01){let et=n*5;W.r+=this.ex*(.5+.5*Math.sin(et))*.9,W.g+=this.ex*(.5+.5*Math.sin(et+2.1))*.7,W.b+=this.ex*(.5+.5*Math.sin(et+4.2))*1}On.uLiftPos.value.set(Ci,d+1.9,-.35),this.finDark=Vt(this.finDark||0,M===5||M===6?s.docked===null?.58:.3:M===7?.12:0,1.6,e),this.dark=Vt(this.dark,y*.72+this.finDark,5,e);let G=u==="night"&&t.crowdT>0&&!t.fin?Math.min(1,t.crowdT/t.crowdLim):0;for(let[et,yt]of this.rooms){let rt=this.floorY(et),Dt=Math.abs(rt+1.45-this.cam.y);if(yt.visible=et<=t.s.hi&&et>=t.s.lo&&Dt<r.vh/2/this.cam.zoom+2.4,!yt.visible)continue;yt.position.y!==rt&&yt.setY(rt);let re=yt.material.uniforms,Ct=Math.max(0,1-Math.abs(et-s.y)*.16),ee=this.newF?.[et]!==void 0?Math.min(1,(n-this.newF[et])*1.2):1;re.uDim.value=(.74+.3*Ct)*(1-this.dark)*(1-m*.55)*ee*(1+this.dawn*.22);let oe=et===0?G*(.5+.5*Math.sin(n*(6+G*8))):0;re.uTint.value.setRGB(1+oe*.45,1-oe*.42,1-oe*.45),re.uAdd.value.setRGB(this.flash,this.flash*.95,this.flash*.8);let Yt=qi[et];Yt&&Yt.uTint.value.setRGB(1,1,1).multiplyScalar((.86+.18*Ct)*(1-this.dark*.9)*(1-m*.4)*ee*(1+this.dawn*.3)).add(this.fcol||(this.fcol=new zt(0,0,0)))}for(let et in this.hidden){let yt=this.hidden[et];if(yt.visible=!!o&&o.id===et&&l>.01,!yt.visible)continue;yt.setY((o.base+1)*le),yt.scale.y=Math.max(.02,l);let rt=yt.material.uniforms;rt.uDim.value=.35+.65*l,rt.uTint.value.setRGB(1,1,1),rt.uAdd.value.setRGB(0,0,0),qi[et].uTint.value.setScalar(.4+.6*l),o.k>0&&o.k<1&&(this.shake=Math.max(this.shake,.55))}if(this.flash=Math.max(0,this.flash-e*2.4),this.sky.material.uniforms.uT.value=n,this.sky.position.set(Ae,0,-3.4),this.sky.material.uniforms.uDim.value=(1-this.dark*.8)*(1-m*.6),this.sky.material.uniforms.uDawn.value=this.dawn,this.sky.material.uniforms.uNight.value=this.nightK=Vt(this.nightK||0,M>=5||this.tour?1:0,.7,e),this.sky.scale.set(1,1,1),this.sky.position.y!==this.cam.y){let et=this.sky.geometry.attributes.position;if(Math.abs((this.skyY??1e9)-this.cam.y)>20){this.skyY=this.cam.y;for(let yt=0;yt<4;yt++)et.setY(yt,(yt<2?45:-45)+this.cam.y);et.needsUpdate=!0}}this.tun.visible=Math.abs(this.floorY(0)+1.45-this.cam.y)<r.vh/2/this.cam.zoom+2,this.tun.position.y=this.floorY(0),this.serveM.position.y=this.floorY(0)+2.46,this.tun.material.uniforms.uT.value=n,this.tun.material.uniforms.uDeep.value=Vt(this.tun.material.uniforms.uDeep.value,t.night?.stage>=2?1:0,1.5,e),this.serveM.visible=this.tun.visible,this.serving(e),this.tree&&(this.tree.mesh.visible=this.tun.visible,this.tree.mesh.position.y=this.floorY(0)),this.lift.setY(d),this.lift.material.uniforms.uTint.value.setRGB(1,1,1);let j=this.lift.material.uniforms;j.uDim.value=L*(1+y*.12)*(1-m*.3),j.uAdd.value.setRGB(this.flash*.5+this.ex*(.1+.1*Math.sin(n*5)),this.flash*.5+this.ex*(.08+.08*Math.sin(n*5+2)),this.flash*.4+this.ex*(.12+.12*Math.sin(n*5+4))),Fn.uTint.value.setScalar(L*(1+y*.1)*(1-m*.2)),this.openT=t.opened&&!this.closed?Math.min(1,this.openT+e*1.5):0;let X=this.shut??this.openT*this.openT*(3-2*this.openT);if(this.doors[0].visible=this.doors[1].visible=X<.995,X<.995){this.doors[0].setY(d),this.doors[1].setY(d),this.doors[0].position.x=-X*1.3,this.doors[1].position.x=X*1.3;for(let et of this.doors){let yt=et.material.uniforms;yt.uDim.value=(.94+.06*Math.sin(n*1.3))*(1-Math.max(0,X-.55)*1.6),yt.uTint.value.setRGB(1,1,1)}}let Q=(t.s.hi+(this.split||0))*le+3.2;this.cableP.mesh.position.set(Ci,d+2.95,-.85),this.cableP.mesh.scale.set(1+z*.3,Math.max(.1,Q+1.2-(d+2.95)),1),this.cableP.mesh.position.x+=Math.sin(n*70)*.012*Math.min(1,Math.abs(this.sag.v)*1.2+z*Math.abs(s.v)*.2),this.roof.mesh.position.set(0,Q-.02,0),this.wheel+=s.v*e*7,this.sheave.mesh.position.set(Ci,Q+1.02,-.85),this.sheave.mesh.rotation.z=-this.wheel,this.roof.mesh.visible=this.sheave.mesh.visible=Q-this.cam.y<r.vh/2/this.cam.zoom+1,this.pit.mesh.position.set(0,t.s.lo*le-.62,0),this.pit.mesh.visible=this.cam.y-t.s.lo*le<r.vh/2/this.cam.zoom+2,ud(this.needle,-(s.y/6.5)*(Math.PI/2),300,16,e),this.needleP.mesh.position.set(Ci,d+2.585,0),this.needleP.mesh.rotation.z=this.needle.x+(z?Math.sin(n*40)*.02*z:0);let _t=s.hand?Math.max(-1,Math.min(1,(s.hand.tgt-s.y)*1.4+s.v*.05)):0;if(this.push=Vt(this.push||0,_t,14,e),this.lever.mesh.position.set(.24,d+.92,-.72),this.lever.mesh.rotation.set(0,0,-.75-this.push*.55),this.soon.length&&(this.odd=!this.odd))for(;this.soon.length;){let et=this.soon.shift();if(ad(et.look,js(et.id+"")))break}this.people(t,e,d,p);let tt=this.op;if(t.night?.stage>=9){let et=t.night,yt=Math.min(1,t.fin?.side||0);this.opX=this.opX??.52;let rt=this.opOut?5.35:.52+yt*2.2,Dt=this.opX;this.opX+=Math.max(-e*1.6,Math.min(e*1.6,rt-this.opX)),tt.x=this.opX,tt.z=Vt(tt.z,this.opOut?-.55:-.7,2,e),tt.y=this.floorY(t.s.hi)+(tt.x<2.7?this.ly-t.lift.y*le:0),tt.speed=Math.abs(this.opX-Dt)/Math.max(e,.001),tt.face=tt.speed>.1?.9:this.opOut&&tt.x>5.3?.55:.6,tt.x>2.9&&tt.lit!=="roof"&&(tt.lit="roof",tt.setLight(qi[t.s.hi]))}else this.opOut||(tt.x=.52,tt.y=d,tt.z=-.78,tt.setLight(Fn),tt.face=this.opFace??.72);tt.pose_=1,tt.up=Vt(tt.up,s.v>2?.8:s.v<-2?-.7:0,5,e),tt.air=Vt(tt.air,p<-20?Math.min(1,(-p-20)/26):0,8,e),tt.lean=Vt(tt.lean,-this.push*.05,8,e),tt.mood=Vt(tt.mood,t.night?.stage>=6?.8:t.fin?-.3:z>.5?-.5:.15,2,e),tt.b.pose.armL=tt.b.pose.armL,tt.b.pose.armR=[0,0,0],tt.b.pose.armL=t.night?.stage>=9?[0,0,0]:[-.95+this.push*.35,0,.35],this.tour&&(tt.beat=this.tour.t*Math.PI*2.1,tt.dance=Vt(tt.dance,this.tour.t>158&&this.tour.t<192?1:0,2,e),tt.mood=Vt(tt.mood,1,2,e)),tt.update(e);let Gt=t.s.hi;this.guy.x=7.5,this.guy.y=this.floorY(Gt)+.38,this.guy.z=-.62,this.guy.mesh.visible=!this.guyGone&&(this.rooms.get(Gt)?.visible??!1),this.guy.lit!==Gt&&(this.guy.lit=Gt,this.guy.setLight(qi[Gt])),this.guy.face=this.guyFace??0,this.guy.talk=this.guyTalk>0?1:0,this.guyTalk=Math.max(0,(this.guyTalk||0)-e),this.guy.mood=this.guyMood??.4;{let et=n%7.5;this.guy.b.pose.armR=this.guyStand?[-.2,0,.1]:[et<1.1?-1.35-Math.sin(et/1.1*Math.PI)*.65:-1.35,0,-.18]}this.guy.mesh.visible&&this.guy.update(e),this.things(t,e,d,p);let $=this.tour?this.moonK=Math.min(1,this.moonK+(this.tour.t>1.6?e/6:0)):this.moonK=t.s.done?1:0,mt=this.moon.mesh;if(mt.visible=$>0&&!!this.rooms.get(t.s.hi)?.visible,mt.visible){let et=1-Math.pow(1-$,3),yt=Math.sin(n*.8)*.02+Math.sin(n*2.2)*.1*(1-et);mt.position.set(5.62,this.floorY(t.s.hi)+2.2+(1-et)*8,-2.15),mt.rotation.set(0,0,yt),this.moonL=.35+.65*Ec(.9,1,$)}else this.moonL=0;this.lights(t,e,d,m),this.bits.step(e,p*e),this.tags(t,e,d),this.kiteT=n,r.render()}floorY(t){return(t+(this.split&&t>this.splitAt?this.split:0))*le}startTour(){this.tour={t:0,y:this.cam.y,z:this.cam.zoom,x:this.cam.x,y0:this.cam.y,z0:this.cam.zoom,x0:this.cam.x,free:0,v:0,k:1}}tourDrag(t,e){let n=this.tour;n.y+=t*le,n.v=(e||0)*le,n.free=6,n.k=0}endTour(){this.tour=null,this.opOut=0,this.opX=void 0,this.op.lit=null,this.guyTalk=0,this.guyFace=0,this.finX=this.camUp=0,this.fz=1,this.dawn=0,this.cam.y=1.28,this.cam.lead=0}touring(t,e){let n=this.tour,s=this.st,a=t.s.hi,r=t.s.lo,o=Math.min(.9,s.vh/((a-r+1)*le+5.4)),l=(a+r+1)/2*le+.5,h=r*le+s.vh/2-3.4,c=[[0,n.y0,n.z0,n.x0],[12,n.y0,n.z0,n.x0],[20,n.y0-3.2,1,Ae],[115,h,1,Ae],[120,h,1,Ae],[129,n.y0,n.z0,n.x0],[157.6,n.y0,n.z0*1.14,n.x0+.3],[164,l,o,Ae],[188,l,o,Ae],[195,n.y0,n.z0,n.x0],[1e5,n.y0,n.z0,n.x0]],f=0;for(;n.t>c[f+1][0];)f++;let d=c[f],p=c[f+1],u=(n.t-d[0])/(p[0]-d[0]),y=f===2?u:u*u*(3-2*u),m=g=>d[g]+(p[g]-d[g])*y;if(n.free>0){n.free-=e,n.held||(n.y+=n.v*e,n.v*=Math.exp(-e*2.6));let g=n.y0+.4,M=n.y;n.y=Math.max(Math.min(h,g),Math.min(g,n.y)),n.y!==M&&(n.v=0);let E=Ec(n.y0-4.5,n.y0-.5,n.y);n.z=Vt(n.z,1+(n.z0-1)*E,5,e),n.x=Vt(n.x,Ae+(n.x0-Ae)*E,5,e),n.k=0}else{n.k=Math.min(1,n.k+e*.3);let g=.5+7*n.k*n.k;n.y=Vt(n.y,m(1),g,e),n.z=Vt(n.z,m(2),g,e),n.x=Vt(n.x,m(3),g,e)}this.cam.y=n.y,this.cam.zoom=n.z,this.cam.x=n.x,n.t>159.6&&n.t<189&&Math.random()<e*34&&this.confetti(-3+Math.random()*14,(a+1.6)*le*Math.random()+r*le*(1-Math.random())*.4+4,1.4,.26,5)}people(t,e,n,s){let a=this.seenN=(this.seenN||0)+1,r=this.st,o=r.vh/2/this.cam.zoom+1.6,l=Math.max(0,Math.min(1,(-s-16)/26)),h=Math.max(0,Math.min(1,(s-14)/30));for(let c of t.people){let f,d=c.st==="ride"||c.st==="board";if(c.sec){if(!t.secret||this.split<.35)continue;f=(t.secret.base+1)*le}else d?f=n:c.y!==void 0&&(c.st==="climb"||c.st==="drop"||c.st==="yank")?f=c.y*le:f=this.floorY(c.f);let p=Math.abs(f+.8-this.cam.y)<o,u=this.figs.get(c.uid);if(!p&&!u)continue;if(u=this.fig(c),u.seen=a,u.mesh.visible=p&&!(d&&this.openT<.04),u.p=c,!p){u.x=c.x,u.y=f,u.z=c.z;continue}if(c.st==="board"&&c.f!==void 0){let E=Math.min(1,c.t/.2);f=this.floorY(c.f)*(1-E)+n*E,u.hop=Math.sin(E*Math.PI)*.16}else c.st==="exit"&&c.t<.16?u.hop=Math.sin(c.t/.16*Math.PI)*.12:u.hop=Vt(u.hop,0,20,e);u.x=c.x,u.y=f,u.z=c.z;let y=d?"car":c.st==="climb"||c.st==="drop"||c.st==="yank"?"shaft":c.sec?t.secret.id:c.f;u.lit!==y&&(u.lit=y,u.setLight(y==="car"?Fn:y==="shaft"?cd:qi[y]||er)),u.speed=c.v||0,u.face=c.face||0,u.talk=Vt(u.talk,c.say&&c.say!=="\u2026"&&!/^\(/.test(c.say)&&c.sayT>.25?1:0,14,e);let m=c.st==="home"?c.f>0?.7:c.good>0?-.35:-.6:c.kind==="sorry"||c.kind==="fair"?c.heard?.35:-.75:c.kind==="charm"||c.kind==="slick"?.75:c.kind==="liar"?t.lift.docked!==null&&t.lift.docked<0?-.8:.3:c.dir<0?-.25:.35;c.sad>0&&(m=-1),c.w<.1&&c.w0>.8&&(m=.6),u.mood=Vt(u.mood,m,6,e),u.brow=c.kind==="sorry"||c.kind==="fair"||c.sad>0?-1:1,u.sleep=Vt(u.sleep,c.asleep?1:0,6,e);let g=t.night?.stage===7&&c.st==="home"&&Math.abs(c.f-t.lift.y)<1.25;g&&(u.face=-.8,m=1),u.wave=Vt(u.wave,c.st==="run"||c.st==="far"||g||c.wave?1:0,10,e),u.panic=Vt(u.panic,d&&!c.stay?l:c.st==="drop"?1:0,10,e),u.air=Vt(u.air,d?l*.6:0,8,e),u.climb=c.st==="climb"?1:0,c.st==="climb"&&(u.speed=1.2,u.face=0,u.mesh.rotation.y=Math.PI),u.up=Vt(u.up,c.up||(d&&Math.abs(s)>6?Math.sign(s)*.6:c.f===0&&c.st==="wait"&&Math.abs(t.lift.y)>.6?Math.sign(t.lift.y)*.5:0),5,e),this.tour?u.beat=this.tour.t*Math.PI*2.1:u.beat=void 0,u.dance=Vt(u.dance,this.tour&&this.tour.t>6&&this.tour.t<194&&!c.say&&(c.st==="home"||d)||t.express>0&&(d||c.st==="wait")||d&&t.chain>=4&&t.S.party&&t.s.items.some(E=>E.id==="disco")?1:0,4,e),u.shake=c.tag==="fast"?.6:c.kind==="liar"&&d&&t.lift.docked<0?.7:0,u.lean=Vt(u.lean,0,6,e);let M=u.mat.uniforms;if(M.uFog.value=c.z<-2.7?Math.min(1,.55+(-c.z-2.7)/60):c.z<-1.7?(-c.z-1.7)*.55:0,M.uGhost.value=c.st==="yank"?Math.min(1,c.t*1.6):0,M.uFade.value=c.st==="yank"?Math.max(0,1.25-c.t):c.leave&&c.x>7?Math.max(0,1-(c.x-7)*2.4):c.crowdOut?.4:1,M.uAdd.value.setRGB(0,0,0),c.st==="yank"&&M.uAdd.value.setRGB(.4,.6,.8),c.sooty&&M.uAdd.value.setRGB(-.14,-.14,-.14),c===t.speaker&&M.uAdd.value.setRGB(.05,.035,.02),u.meta.dog&&(u.sit=Vt(u.sit,d&&!c.joy?1:(c.f!==void 0&&c.st==="home"&&c.v<.1,0),7,e),u.wag=Vt(u.wag??.3,c.joy||t.s.flags.soup===2?1:t.lift.docked===0?.55:.22,5,e),u.tiltHead=Vt(u.tiltHead||0,t.lift.docked===0&&c.t%6<2.4?.35:0,6,e),u.face=d?.62:c.face,c.joy&&(u.hop=Math.abs(Math.sin(this.t*13))*.14),c.st==="home"&&t.s.flags.park)){let E=this.t*1.7;u.x=5+Math.sin(E)*1.5,u.z=-.9+Math.cos(E)*.55,u.face=Math.cos(E)>0?1:-1,u.speed=3.2}if(u.update(e),c.st==="climb"&&(u.mesh.rotation.y=Math.PI,u.mesh.position.x=c.x+Math.sin(u.phase)*.02),c.st==="drop"&&(u.mesh.rotation.z=(c.spin||0)*c.t*.6,c.fall&&(u.mesh.rotation.z=Math.sin(c.t*2)*.2)),c.flat&&c.t<1.2){let E=Math.max(0,1-c.t);u.mesh.scale.y*=1-E*.72,u.mesh.scale.x*=1+E*.5,u.mesh.scale.z*=1+E*.4}(c.st==="far"||c.st==="come"&&c.d==="roz")&&(u.speed=c.v?2.1:0,u.face=0,u.mesh.rotation.y=0),u.meta.bees&&Math.random()<e*14&&this.bits.put({x:u.x+(Math.random()-.5)*.7,y:u.y+.9+Math.random()*.7,z:u.z+.2,vx:(Math.random()-.5)*2,vy:(Math.random()-.5)*2,sway:1.5,life:.7,size:.045,r:.95,gg:.75,b:.1,kind:2}),u.meta.smoke&&Math.random()<e*3&&this.bits.put({x:u.x+.1,y:u.y+1.02*u.scale,z:u.z+.32,vy:.35,sway:.12,life:1.6,size:.05,grow:.09,r:.6,gg:.6,b:.62,a:.3,kind:2}),u.meta.spark&&Math.random()<e*u.meta.spark&&this.bits.put({x:u.x+.25,y:u.y+.85,z:u.z+.3,vx:(Math.random()-.5)*1.6,vy:Math.random()*1.6,g:4,life:.4,size:.06,r:1,gg:.8,b:.3}),c.st==="yank"&&Math.random()<.8&&this.bits.put({x:u.x+(Math.random()-.5)*.6,y:u.y+Math.random()*1.2,z:u.z,vy:2+Math.random()*3,life:.6,size:.09,r:.5,gg:.8,b:1})}for(let[c,f]of this.figs)f.seen!==a&&(this.scene.remove(f.mesh),f.dispose(),this.figs.delete(c))}things(t,e,n,s){let a=this.t;for(let o of this.stuff){o.pop=Math.min(1,o.pop+e*3);let l=o.pop<1?1+Math.sin(o.pop*Math.PI)*.6:1,h=o.mesh;h.position.set(o.x,n+o.y,o.z),h.scale.setScalar(o.k*l*(.2+.8*o.pop)),o.pl==="under"&&(h.rotation.z=Math.sin(a*2.1+o.i)*.05+Math.max(-.5,Math.min(.5,this.sag.v*.25)),h.scale.y*=1+Math.max(-.15,Math.min(.2,s*.006))),o.id==="disco"&&(h.rotation.y=a*1.4),o.id==="balloon"&&(h.rotation.z=Math.sin(a*1.2)*.08),o.id==="pacemaker"&&h.scale.setScalar(o.k*(1+.12*Math.max(0,Math.sin(a*5)))),o.id==="moon"&&(h.rotation.y=a*.3),o.id==="bear"&&(h.scale.y*=1+this.sag.x*.6),o.id==="recorder"&&o.rk.k&&(h.rotation.z=.5)}let r=t.phase==="after"&&t.offers;if(this.table){this.tableX=Vt(this.tableX,r?4.75:9.4,r?5:3,e);let o=this.floorY(0);this.table.mesh.position.set(this.tableX,o,-.55),this.table.mesh.visible=this.tableX<9.2;for(let l of this.counter){l.pop=l.o.gone?Math.max(0,l.pop-e*5):Math.min(1,l.pop+e*2.4);let h=l.mesh,c=this.tableX+(l.i-1)*.8;h.visible=this.table.mesh.visible&&l.pop>.01,h.position.set(c,o+.66+(l.pl==="under"?.42:l.pl==="front"?.26:0)+Math.abs(Math.sin(a*2.4+l.i*.9))*.045,-.5),h.scale.setScalar(1.12*l.pop),h.rotation.y=Math.sin(a*.9+l.i)*.45}}}lights(t,e,n,s){let a=this.glow,r=this.t,o=1-this.dark*.8;if(a.begin(),this.tun.visible){let h=.92+.08*Math.sin(r*1.9),c=this.floorY(0);a.add(5.55,c+1.15,-2.3,3.9*h,1,.82,.52,.3*o),a.add(5.55,c+.15,-1.6,3.2,1,.8,.5,.16*o)}if(this.tree?.mesh.visible){let h=this.floorY(0);a.add(3.42,h+.95,-1.6,1.9,1,.72,.42,.2*o*(.85+.15*Math.sin(r*2.3))),a.add(3.42,h+1.72,-1.9,.55,1,.88,.5,.55*o)}if(t.secret&&this.split>.3){let h=(t.secret.base+1)*le,c=this.split;t.secret.id==="limbo"?(a.add(5.02,h+2.5,-2.3,2.6,1,.3,.65,.3*c),a.add(4.1,h+1.45,-1.3,1.1,1,.6,.25,.5*c*(.85+.15*Math.sin(r*17))),a.add(6,h+1.45,-1.3,1.1,1,.6,.25,.5*c*(.85+.15*Math.sin(r*15+2)))):a.add(4.95,h+1.05,-.6,3.4,.75,.82,1,.2*c)}a.add(Ci,n+1.9,.15,3.6+this.ex,1,.72,.4,(.17+this.ex*.12+t.hush*.12)*(1-s)),a.add(Ci,n+2.33,-.2,1.3,1,.85,.6,.5*(1-s));for(let[h,c]of this.rooms)if(c.visible){let f=this.floorY(h);a.add(.2,f+2.2,-1.9,.8,1,h<0?.55:.8,h<0?.3:.55,.4*o),h===t.s.hi&&a.add(7.5,f+1,-.2,1.8,1,.8,.5,.1*o)}if(this.moonL){let h=this.moon.mesh.position,c=this.moonL;a.add(h.x,h.y,-2.05,2.3,.82,.88,1,.55*c),a.add(h.x,h.y-.3,-1.4,6.5,.72,.8,1,.16*c)}if((t.fin||this.dawn>0)&&a.add(Ci,n+1.2,.4,6+this.dawn*5,1,.86,.62,this.dawn*.5),this.beam){let h=this.beam;h.t+=e;let c=Math.max(0,1-h.t/1.5);if(c<=0)this.beam=null;else for(let f=0;f<9;f++)a.add(h.x,h.y+f*1.7,.2,2.6,.55,.8,1,c*.5)}if(t.phase==="after"&&this.table?.mesh.visible)for(let h of this.counter)h.pop>0&&a.add(h.mesh.position.x,h.mesh.position.y+.15,-.75,1.5,1,.8,.42,.3*h.pop);if(this.dressed?.has("moon")){let h=this.stuff.find(c=>c.id==="moon");h&&a.add(h.x,n+h.y-.26,.1,2.6,.8,.85,1,.4)}if(a.end(),!s&&Math.random()<e*5&&this.bits.put({x:.3+Math.random()*2.3,y:n+Math.random()*2.3,z:.1,vy:-.05+Math.random()*.1,sway:.06,life:2.6,size:.022,r:1,gg:.8,b:.5,a:.35,lift:1}),Math.abs(t.lift.v)>6&&Math.random()<e*Math.abs(t.lift.v)*4){let h=Math.sign(t.lift.v);this.bits.put({x:Math.random()<.5?.06:2.84,y:this.cam.y+h*this.st.vh*.3*Math.random(),z:.1,vy:-h*3,life:.28,size:.7,w:.035,r:1,gg:.85,b:.6,a:.5,kind:0})}if(t.total>2.4&&Math.abs(t.lift.v)>.6&&Math.random()<e*22){let h=Math.random()<.5?.42:2.48;this.bits.put({x:h,y:n+2.6*Math.random(),z:-.4,vx:(Math.random()-.5)*2.5,vy:Math.random()*1.5,g:7,life:.45,size:.05,r:1,gg:.7,b:.3})}}tags(t,e,n){let s=this.tick,a=this.t,r=t.hush;s.begin();let o=this.st.vh/2/this.cam.zoom,l=1/Math.sqrt(this.cam.zoom);for(let h of this.figs.values()){let c=h.p;if(!c||!h.mesh.visible||c.stay)continue;let f=!this.tour&&(c.st==="ride"||c.st==="board"||c.st==="wait"||c.st==="run"||c.st==="come"&&c.z>-2.4);if(h.tk=Vt(h.tk||0,f&&this.openT>.55&&!(c.st==="ride"&&c.fixed&&c.d==="roz")?1:0,12,e),h.tk<.03)continue;let d=t.S.know&&["liar","oops","charm","slick"].includes(c.kind),p=c.st==="ride"&&t.lift.docked!==null&&c.tk===t.lift.docked,u=c.tk===null||c.tk===void 0?"?":c.tk,y=c.st==="ride"||c.st==="board",m=(y?.5:.46)*h.tk*l*(1+(p?.15*Math.sin(a*14):0)),g=c===t.speaker?.25:1-r*.5;s.add(u,h.mesh.position.x+(c.slot%2?.02:0),Math.min(h.top+.27+Math.sin(a*2.3+h.uid)*.015,y?n+2.4:1e9),h.z+.2,m,Math.sin(a*2+h.uid)*.05+(d?Math.sin(a*22)*.16:0),g),d&&s.add("!",h.mesh.position.x+.24,h.top+.45,h.z+.22,.26,0,g)}if(t.s.flags.fetch&&!this.tour&&t.phase==="night"&&!t.fin)for(let h of this.figs.values()){let c=h.p;!c||!h.mesh.visible||c.st!=="home"||c.f>=0||!(c.good>0)||c.stay||(h.ask=Vt(h.ask||0,t.lift.docked===c.f?1:0,7,e),h.ask>.03&&s.add(99,h.mesh.position.x,h.top+.22+Math.sin(a*2.6+h.uid)*.035,h.z+.2,.34*h.ask*l,0,(.72+.28*Math.sin(a*3.2+h.uid))*h.ask*(1-r)))}s.end()}hats(){let t=this.op.y,e=this.op.x,n=this.op.z,s=this.op.light;this.scene.remove(this.op.mesh),this.op.dispose(),this.op=new ln("o s2 uniform short:#3a2a20",11,s),Object.assign(this.op,{x:e,y:t,z:n,lit:"roof"}),this.scene.add(this.op.mesh);for(let[a,r]of this.figs)r.p?.d==="todd"&&(r.p.look+=" bellhop",this.scene.remove(r.mesh),r.dispose(),this.figs.delete(a))}serving(t){if(this.serveK-=t,this.serveK>0||!this.serveM.visible)return;this.serveK=.5;let e=Math.floor(10934e7+(Date.now()/1e3-1798e6)*1.96),n=e.toLocaleString("en-US");if(n===this.serveS)return;this.serveS=n;let s=this.serve,a=s.getContext("2d");a.fillStyle="#0a0908",a.fillRect(0,0,s.width,s.height),a.font='52px "Limelight", serif',a.textAlign="center",a.textBaseline="middle",a.fillStyle="#ffd98a",a.shadowColor="#ff9a2a",a.shadowBlur=9,a.fillText(n,s.width/2,s.height/2+3),this.serveT.needsUpdate=!0}event(t,e){let n=this.bits,s=t.p,a=s&&this.figs.get(s.uid),r=this.ly??0,o=Math.random;switch(t.type){case"board":{let l=Math.max(0,s.w);if(this.sag.v-=.35+Math.min(5.5,l*1.7),s.w<0&&(this.sag.v+=1.2),a?.bump(-2.2),l>1.4){this.shake=Math.min(1,this.shake+.25+l*.12);for(let h=0;h<10+l*5;h++)n.put({x:.2+o()*2.5,y:r-.15,z:0,vx:(o()-.5)*1.4,vy:-o()*1.2,g:2.5,life:.9,size:.06,grow:.08,r:.5,gg:.42,b:.34,a:.5,kind:2})}break}case"out":if(this.sag.v+=.5+Math.min(3,Math.max(0,s.w)*.9),a?.bump(3),t.f>0)for(let l=0;l<9;l++)n.put({x:3.2+o()*.6,y:this.floorY(t.f)+.4+o()*1.2,z:-.4,vx:(o()-.3)*1.5,vy:.5+o()*1.6,life:.7,size:.09,r:1,gg:.9,b:.6});else for(let l=0;l<9;l++)n.put({x:3.2+o()*.6,y:this.floorY(t.f)+.1,z:-.4,vx:(o()-.3)*1.2,vy:.6+o()*1.4,life:.6,size:.08,r:1,gg:.38,b:.08});break;case"dock":if(t.moved&&(this.sag.v+=t.perfect?1.1:-.7,t.perfect)){let l=Math.min(26,10+t.chain*2);for(let h=0;h<l;h++){let c=h/l*6.28;n.put({x:Ci+Math.cos(c)*1.35,y:r+1.25+Math.sin(c)*1.3,z:.2,vx:Math.cos(c)*1.6,vy:Math.sin(c)*1.6,drag:2,life:.55,size:.13,r:1,gg:.82,b:.4})}}break;case"crash":this.shake=Math.min(1.3,.35+t.hit*.055),this.sag.v-=Math.min(7,t.hit*.6);for(let l=0;l<46;l++)n.put({x:.1+o()*2.8,y:r-.2,z:.1,vx:(o()-.5)*6,vy:1+o()*3.4,g:5,drag:1.6,life:1.1,size:.1,grow:.2,r:.42,gg:.34,b:.28,a:.5,kind:2});for(let l of this.figs.values())l.p?.st==="ride"&&l.bump(-6);break;case"boing":this.shake=.5,this.sag.v-=3;for(let l of this.figs.values())l.p?.st==="ride"&&l.bump(5);break;case"thump":this.shake=Math.min(1,this.shake+.32),this.sag.v+=t.v>0?-1.6:1.6;for(let l=0;l<14;l++)n.put({x:s.x+(o()-.5)*.5,y:s.y*le+.8,z:.2,vx:(o()-.5)*6,vy:(o()-.5)*6,drag:3,life:.4,size:.15,r:1,gg:.8,b:.4});break;case"splat":for(let l=0;l<12;l++)n.put({x:s.x+(o()-.5),y:this.floorY(e.s.lo)+.1,z:-.3,vx:(o()-.5)*3,vy:1+o()*2,g:6,life:.7,size:.1,grow:.1,r:.5,gg:.4,b:.3,a:.5,kind:2});break;case"caught":case"climbin":this.sag.v-=2;break;case"yank":this.flash=.55,this.beam={x:s.x,y:s.y*le,t:0},this.sag.v+=1.8;break;case"boom":this.flash=1.1,this.shake=1.4;for(let l=0;l<90;l++){let h=o()*6.28,c=2+o()*9;n.put({x:Ci,y:r+1.2,z:.3,vx:Math.cos(h)*c,vy:Math.sin(h)*c,drag:2.2,g:2,life:.5+o()*.6,size:.16+o()*.3,r:1,gg:.55+o()*.3,b:.15})}break;case"coin":if(t.n>0&&t.at){let l=this.figs.get(t.at.uid);if(l)for(let h=0;h<Math.min(7,t.n);h++)n.put({x:l.mesh.position.x+(o()-.5)*.2,y:l.top,z:l.z+.25,vx:(o()-.5)*1.6,vy:2.4+o()*1.6,g:8,life:.75,size:.15,r:1,gg:.76,b:.28,kind:3})}break;case"express":this.flash=.5;for(let l=0;l<80;l++)this.confetti(Ci+(o()-.5)*2,r+2.6,4);break;case"party":for(let l=0;l<30;l++)this.confetti(3.4+o()*1.5,r+1.6,2.6);break;case"heard":for(let l=0;l<16;l++)a&&n.put({x:a.x+(o()-.5)*.6,y:a.y+.5+o(),z:a.z+.2,vy:.5+o()*.7,sway:.2,life:1.3,size:.1,r:1,gg:.85,b:.55,lift:1});break;case"lighter":if(this.sag.v+=Math.min(3.4,(t.from-t.to)*1.9),a){a.bump(2.4);for(let l=0;l<12;l++)n.put({x:a.x+(o()-.5)*.5,y:a.y+1+o()*.4,z:a.z+.1,vy:.9+o()*.9,sway:.3,life:1.2,size:.13,grow:-.05,r:.32,gg:.26,b:.3,a:.55,kind:2,lift:1})}break;case"item":this.dress(e.s.items),this.sag.v-=1.6;for(let l=0;l<34;l++)this.confetti(Ci+(o()-.5)*2.4,r+2.7,3);break;case"soon":this.soon.unshift(...t.d);break;case"offer":this.offer(t.offers);break;case"night":this.counter.length&&this.offer(null);for(let l of e.night.opened||[])(this.newF=this.newF||{})[l]=this.t;this.dress(e.s.items),this.soon.push(...e.people.filter(l=>l.st==="home").sort((l,h)=>Math.abs(l.f-e.lift.y)-Math.abs(h.f-e.lift.y)).map(l=>({look:l.look,id:l.d})));break;case"soupjoy":{let l=e.people.find(h=>h.d==="soup");l&&(l.joy=1);break}case"found":for(let l=0;l<20;l++)n.put({x:4+(o()-.5),y:this.floorY(s.f)+.6+o(),z:-.3,vy:.8+o(),life:1,size:.12,r:1,gg:.8,b:.5});break;case"park":for(let l=0;l<40;l++)n.put({x:3.4+o()*3.4,y:this.floorY(3)+2.6*o(),z:-.2,vy:-.2,sway:.5,life:3,size:.08,w:.6,r:.95,gg:.97,b:.5,kind:1,vr:2,rot:o()*6});break;case"saved":for(let l=0;l<26;l++)n.put({x:3.2+o(),y:this.floorY(s.f)+o()*2,z:-.3,vy:1+o()*1.6,sway:.2,life:1.2,size:.13,r:1,gg:.92,b:.7});break;case"missed":a?.bump(-3);break;case"fall":break}}confetti(t,e,n,s=.075,a=1.8){let r=Math.random,o=[[.95,.3,.35],[1,.8,.3],[.35,.75,.9],[.5,.85,.45],[1,.95,.85]][Math.floor(r()*5)];this.bits.put({x:t,y:e,z:.25,vx:(r()-.5)*n,vy:r()*n,g:3.4,drag:1.4,sway:.5,life:a+r(),size:s,w:.7,rot:r()*6,vr:(r()-.5)*10,r:o[0],gg:o[1],b:o[2],kind:1})}pick(t,e,n){let s=null,a=44,r={x:0,y:0};for(let o of this.figs.values()){if(!o.mesh.visible||!o.p)continue;this.st.project(o.mesh.position.x,o.y+o.hop+.75*o.scale,o.z,r);let l=this.st.px*this.cam.zoom,h=Math.abs(r.x-t)/(l*.34+8),c=Math.abs(r.y-e)/(l*.9+8),f=Math.max(h,c)*40;f<a&&(a=f,s=o.p)}return s}pickItem(t,e){let n={x:0,y:0};for(let s of this.counter){if(!s.mesh.visible||s.o.gone)continue;this.st.project(s.mesh.position.x,s.mesh.position.y+.1,-.5,n);let a=this.st.px*this.cam.zoom;if(Math.abs(n.x-t)<a*.42&&Math.abs(n.y-e)<a*.75)return s.i}return-1}};var xe=(i,t,e,n)=>{let s=document.createElement(i);return t&&(s.className=t),n!==void 0&&(s.innerHTML=n),e?.appendChild(s),s},ta=i=>String(i).replace(/[&<>"]/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[t]),Sl=class{constructor(t){this.root=t,this.top=xe("div","top",t),this.menuB=xe("button","mb",this.top,'<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'),this.menuB.setAttribute("aria-label","Menu"),this.day=xe("div","day",this.top,"<b></b><i></i>"),this.xp=xe("div","xp",this.top,[..."EXPRESS"].map(e=>`<b>${e}</b>`).join("")),this.coins=xe("div","coins",this.top,"<i></i><b>0</b>"),this.card=xe("div","card",t),this.cardQ=[],this.cardT=0,this.phone=xe("div","phone",t),this.talkE=xe("div","talk",t),this.panel=xe("div","panel",t),this.btn=new Map,this.bub=Array.from({length:12},()=>({e:xe("div","bub",t),p:null,t:0})),this.alarm=xe("div","alarm",t,'<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="25"/><circle class="v" cx="30" cy="30" r="25"/></svg><b></b><em></em>'),this.big=xe("div","big",t),this.hint=xe("div","hint",t),this.off=xe("div","offer",t),this.next=xe("button","next",t),this.lbs=Array.from({length:8},()=>xe("div","lbs",t)),this.nms=[],this.pops=[],this.last={},this.o={x:0,y:0}}floors(t,e){if(!(this.pl===t&&this.ph===e)){this.pl=t,this.ph=e,this.panel.innerHTML="",this.btn.clear(),this.ptr=xe("i","ptr",this.panel);for(let n=e;n>=t;n--){let s=xe("div","fb"+(n>0?" u":n<0?" d":" l"),this.panel,`<b>${n===0?"L":Math.abs(n)}</b><u></u>`);this.btn.set(n,s)}}}show(t){!t.how&&t.d!=="todd7"||(this.cardQ.length>1&&this.cardQ.shift(),this.cardQ.push({n:t.name,a:t.age,h:t.how,s:t.story&&!String(t.d).startsWith("c")}))}say(t,e,n){if(t.st==="gone")return;let s=this.bub.find(a=>a.p===t)||this.bub.find(a=>!a.p)||this.bub.reduce((a,r)=>r.t<a.t?r:a);s.p=t,s.t=n,s.e.textContent=e,s.e.className="bub on"+(t.st==="far"||t.st==="run"?" yell":""),s.w=0,s.k=0}confess(t,e,n){this.talkE.innerHTML=`<span>${ta(t.name)}</span><p></p>`,this.talkE.className="talk on",this.tp=this.talkE.lastChild,this.tx=e,this.ti=0,this.tt=n,this.tw=t;for(let s of this.bub)s.p===t&&(s.p=null,s.e.className="bub")}quiet(t,e,n=""){this.talkE.innerHTML=`<span>${n}</span><p></p>`,this.talkE.className="talk on last",this.tp=this.talkE.lastChild,this.tx=t,this.ti=0,this.tc=-1,clearTimeout(this.qt),e<90&&(this.qt=setTimeout(()=>{this.tx===t&&this.hushEnd()},e*1e3))}hushBubbles(){for(let t of this.bub)t.p=null,t.e.className="bub"}hushEnd(){this.talkE.className="talk",this.tx=null}ring(t){this.phone.innerHTML=`<b><svg viewBox="0 0 24 24"><path d="M6.6 3.5 9 3l1.8 4.3-2 1.6a13 13 0 0 0 6.300 6.300l1.600-2L21 15l-.5 2.400c-.3 1.600-1.600 2.700-3.200 2.600C10 19.600 4.400 14 4 6.700c-.1-1.600 1-2.900 2.600-3.200Z"/></svg>${t==="up"?"UPSTAIRS":"DOWNSTAIRS"}</b><p></p>`,this.phone.className="phone on ring "+t}phoneSay(t,e,n){this.phone.classList.contains("on")||this.ring(t),clearTimeout(this.pht),this.pht=setTimeout(()=>{this.phone.className="phone on "+t;let s=this.phone.querySelector("p");s.textContent=e,s.style.animation="none",s.offsetWidth,s.style.animation=""},n*1e3)}hang(){clearTimeout(this.pht),this.phone.className="phone"}clearCards(t=0){this.cardQ.length=0,this.cardT=0,this.card.className="card",this.mum=t}bigText(t,e="",n=2200){clearTimeout(this.bt),this.big.innerHTML=t,this.big.className="big on "+e,n&&(this.bt=setTimeout(()=>{this.big.className="big "+e},n))}bigOff(){this.big.className="big"}hintText(t){this.last.hint!==t&&(this.last.hint=t,t&&(this.hint.innerHTML=t),this.hint.className="hint"+(t?" on":""))}pop(t,e,n,s=""){let a=xe("div","pop "+s,this.root);a.textContent=t,a.style.transform=`translate(${e}px,${n}px) translate(-50%,-50%)`,xe("i","",a),setTimeout(()=>a.remove(),900)}offer(t,e,n){this.off.innerHTML="",xe("h2","",this.off,"Lost &amp; Found");let s=xe("div","row",this.off);t.offers.forEach((a,r)=>{let o=Oe[a.id],l=xe("button","it",s,`<b>${o.name}</b><p>${o.does}</p><i>${o.from}</i><u></u>`);l.onclick=()=>e(r),a.el=l}),this.next.textContent=Sn[t.s.night%7],this.next.onclick=n,this.priceTags(t)}priceTags(t){for(let e of t.offers||[])e.el&&(e.el.className="it"+(e.gone?" gone":"")+(e.cost>t.s.coins?" dear":""),e.el.lastChild.textContent=e.gone?"yours":e.cost?e.cost+"\xA2":"");this.off.firstChild.innerHTML=t.took?"The rest are for sale":"Lost &amp; Found. Take one."}sync(t,e,n){let s=e.st,a=t.s,r=this.last,o=(b,w,v)=>{r[b]!==w&&(r[b]=w,v(w))},l=t.phase==="night"&&!t.fin&&t.opened,h=!!t.fin||!!t.night?.gone;if(o("mode",(t.phase==="title"||e.closed?"title ":"")+(t.night?.stage===3&&!t.night.gone?"wait ":"")+(h?"cine ":"")+(e.tour?"tour ":"")+(t.hush>.4?"hush ":"")+(t.express>0?"express ":"")+(a.set.left?"left ":"")+t.phase,b=>{this.root.className=b}),o("day",Sn[(t.phase==="after"?(a.night+6)%7:a.night)%7].slice(0,3),b=>{this.day.firstChild.textContent=b}),o("left",l||t.phase==="night"?Math.max(0,t.left):"",b=>{this.day.lastChild.textContent=b}),o("coins",a.coins,b=>{this.coins.lastChild.textContent=b,this.coins.classList.remove("bump"),this.coins.offsetWidth,this.coins.classList.add("bump")}),o("xp",t.express>0?8:Math.floor(t.meter/100*7.01),b=>{[...this.xp.children].forEach((w,v)=>w.className=v<b?"on":""),this.xp.className="xp"+(b===8?" full":b?" some":"")}),this.floors(a.lo,a.hi),this.pt=(this.pt||0)-n,this.pt<=0){this.pt=.09;let b=new Set,w={};for(let v of t.people)(v.st==="ride"||v.st==="board")&&!v.stay&&v.tk&&b.add(v.tk),(v.st==="wait"||v.st==="come")&&(w[v.f]=(w[v.f]||0)+1);for(let[v,x]of this.btn){let T=(b.has(v)||b.has(99)&&v>0?"lit ":"")+(w[v]?"call ":"")+(t.lift.docked===v?"here":"");x.c!==T&&(x.c=T,x.className="fb "+(v>0?"u ":v<0?"d ":"l ")+T);let C=w[v]||"";x.n!==C&&(x.n=C,x.lastChild.textContent=C)}}o("side",s.vw>9?Math.round(s.w/2+s.px*4)+(a.set.left?"l":"r"):"",b=>{let w=parseInt(b),v=b.endsWith("l");this.panel.style.left=b?v?s.w-w-40+"px":w+14+"px":"",this.panel.style.right=b?"auto":""});let c=a.hi-a.lo+1;if(this.ptr.style.transform=`translateY(${((a.hi-t.lift.y)*24+12).toFixed(1)}px)`,this.cardT>0&&(this.cardT-=n*(this.cardQ.length>1?1.5:1),this.cardT<=0&&(this.card.className="card")),this.mum>0)this.mum-=n;else if(this.cardT<=(this.cardQ.length?0:-1)&&this.cardQ.length){let b=this.cardQ.shift();this.card.innerHTML=`<b>${ta(b.n)}${b.a?`, ${ta(b.a)}`:""}</b><p>${ta(b.h)}</p>`,this.card.className="card",this.card.offsetWidth,this.card.className="card on",this.cardT=1.35+(b.h||"").length*.034+(b.s?1:0)}let f=e.cam.zoom,d=s.w,p=this.o,u=0,y=this.bub.filter(b=>b.p);for(let b of y){let w=b.p,v=w.uid==="op"?e.op:e.figs.get(w.uid);if(b.t-=n,b.k=Math.min(1,b.k+n*9),b.t<=0||!v||!v.mesh.visible||w.st==="gone"||t.hush>.5&&w!==t.speaker){b.p=null,b.e.className="bub";continue}b.w||(b.w=b.e.offsetWidth,b.h=b.e.offsetHeight);let x=w.st==="ride"||w.st==="board",T=w.stay||w.st==="home"||w.st==="exit"?.1:.34;s.project(v.mesh.position.x,v.top+(w.st==="far"?.1:T),v.z,p),b.x=Math.max(b.w/2+6,Math.min(d-b.w/2-(a.set.left,6),p.x)),b.y=p.y,b.car=x;let C=this.phone.classList.contains("on")?196:this.cardT>0||this.mum>0?122:40;b.off=b.y-b.h<C-(C===40?b.h:6)||b.y>s.h+20}let m=this.bub.filter(b=>b.p).sort((b,w)=>w.y-b.y);for(let b=1;b<m.length;b++)for(let w=0;w<b;w++){let v=m[w],x=m[b];Math.abs(v.x-x.x)<(v.w+x.w)/2+4&&x.y>v.y-v.h-4&&x.y-x.h<v.y&&(x.y=v.y-v.h-5)}for(let b of m){let w=.6+.4*b.k;b.e.style.transform=`translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px) translate(-50%,-100%) scale(${w.toFixed(2)})`,b.e.style.opacity=b.off?0:Math.min(1,b.t*6)}if(this.tx){this.ti+=n*34;let b=Math.min(this.tx.length,Math.floor(this.ti));b!==this.tc&&(this.tc=b,this.tp.innerHTML=`${ta(this.tx.slice(0,b))}<s>${ta(this.tx.slice(b))}</s>`)}let g=l&&t.crowdT>.01&&!t.stairsing&&!t.night.nofail||t.night?.stage===3&&!t.night.gone&&t.crowdT>.5;if(o("al",g,b=>{this.alarm.classList.toggle("on",!!b)}),g){let b=Math.max(0,t.crowdLim-t.crowdT),w=t.crowdT/t.crowdLim;s.project(5,3.05,-.4,p);let v=this.phone.classList.contains("on")?236:158,x=s.h-74,T=Math.max(v,Math.min(x,p.y-6)),C=p.y-6<v-40?1:p.y-6>x+40?-1:0;this.alarm.style.transform=`translate(${Math.min(d-70,Math.max(40,p.x)).toFixed(0)}px,${T.toFixed(0)}px) translate(-50%,-50%) scale(${(1+.09*Math.sin(t.t*(8+w*10))*(.4+w)).toFixed(3)})`,o("alS",Math.ceil(b),R=>{this.alarm.querySelector("b").textContent=R}),o("alO",C,R=>{this.alarm.querySelector("em").textContent=R>0?"\u25B2 LOBBY":R<0?"LOBBY \u25BC":""}),this.alarm.querySelector(".v").style.strokeDashoffset=(157*(1-w)).toFixed(1)}let M=0;if(t.S.scale&&t.phase==="night")for(let b of t.riders()){if(M>=8||b.stay)continue;let w=e.figs.get(b.uid);if(!w)continue;s.project(w.mesh.position.x,w.y+.1,w.z,p);let v=this.lbs[M++],x=Math.round(b.w*100)+" lb";v.t!==x&&(v.t=x,v.textContent=x),v.style.transform=`translate(${p.x.toFixed(0)}px,${(p.y+4).toFixed(0)}px) translate(-50%,0)`,v.style.opacity=1}for(;M<8;M++)this.lbs[M].style.opacity!=="0"&&(this.lbs[M].style.opacity=0);if(e.tour||this.nmOn){let b=e.tour,w=b&&b.t>9?Math.max(0,Math.min(1,(b.z-.82)*8)):0,v=0;if(this.nmOn=w>0,w>0)for(let x of e.figs.values()){let T=x.p;if(!T||!x.mesh.visible||T.st!=="home"||v>27)continue;let C=this.nms[v]||(this.nms[v]=xe("div","nm",this.root));v++,C.n!==T.name&&(C.n=T.name,C.textContent=T.name,C.className=T.name.length>11?"nm lg":"nm"),s.project(x.mesh.position.x,x.y-.02,0,p),C.style.transform=`translate(${p.x.toFixed(1)}px,${(p.y+1+(T.slotted%2?11:0)).toFixed(1)}px) translate(-50%,0)`,C.style.opacity=w*Math.max(0,Math.min(1,(s.h-225-p.y)/40))}for(;v<this.nms.length;v++)this.nms[v].style.opacity=0}let E=!e.closed&&t.phase==="after"&&t.offers&&t.lift.docked===0&&!this.menuOpen;o("off",!!E,b=>{this.off.classList.toggle("on",b)}),o("next",!e.closed&&t.phase==="after"&&(t.took>0||!t.offers)&&!this.menuOpen,b=>{this.next.classList.toggle("on",b)})}};var Tl=class{constructor(t,e,n){this.el=t,this.view=e,this.on=n,this.id=null,this.log=[],this.moved=0,this.wheelV=0,this.keys=0,this.kv=0;let s={passive:!1};t.addEventListener("pointerdown",r=>{if(!(this.id!==null||r.pointerType==="mouse"&&r.button)){r.preventDefault(),this.id=r.pointerId;try{t.setPointerCapture(r.pointerId)}catch{}this.x0=this.x=r.clientX,this.y0=this.y=r.clientY,this.t0=r.timeStamp,this.moved=0,this.log=[[r.timeStamp,r.clientY]],n.down()}},s),t.addEventListener("pointermove",r=>{if(r.pointerId!==this.id)return;r.preventDefault();let o=r.getCoalescedEvents?.()||[r],l=o.length?o[o.length-1]:r,h=l.clientY-this.y,c=l.clientX-this.x;this.y=l.clientY,this.x=l.clientX,this.moved=Math.max(this.moved,Math.hypot(this.x-this.x0,this.y-this.y0));let f=r.timeStamp;for(this.log.push([f,this.y]);this.log.length>2&&f-this.log[0][0]>90;)this.log.shift();this.moved>5&&n.move(-h/this.px(),this.speed(f)),c&&n.side?.(c/this.view.st.w)},s);let a=r=>{if(r.pointerId!==this.id)return;this.id=null;let o=this.moved<11&&r.timeStamp-this.t0<420&&r.type==="pointerup";this.log.length&&r.timeStamp-this.log[this.log.length-1][0]>70&&(this.log=[]),n.up(o?0:this.speed(r.timeStamp)),o&&n.tap(r.clientX,r.clientY)};t.addEventListener("pointerup",a,s),t.addEventListener("pointercancel",a,s),t.addEventListener("lostpointercapture",r=>{r.pointerId===this.id&&a(r)});for(let r of["touchstart","touchmove","touchend","gesturestart","contextmenu","dblclick","selectstart"])t.addEventListener(r,o=>o.preventDefault(),s);addEventListener("wheel",r=>{if(r.target.closest?.(".sheet"))return;r.preventDefault();let o=-Math.max(-120,Math.min(120,r.deltaY*(r.deltaMode?30:1)))/260;this.wheeling||(this.wheeling=!0,n.down()),this.wheelV=this.wheelV*.6+o*9,n.move(o,this.wheelV),clearTimeout(this.wt),this.wt=setTimeout(()=>{this.wheeling=!1,n.up(this.wheelV*.5),this.wheelV=0},85)},s),addEventListener("keydown",r=>{let o={ArrowUp:1,w:1,ArrowDown:-1,s:-1," ":2,ArrowRight:3,d:3}[r.key];if(!(!o||r.target.closest?.("button,.sheet"))&&(r.preventDefault(),!r.repeat)){if(o===3){n.side?.(.5);return}this.keys||n.down(),this.keys=o}}),addEventListener("keyup",r=>{let o={ArrowUp:1,w:1,ArrowDown:-1,s:-1," ":2}[r.key];o&&o===this.keys&&(this.keys=0,n.up(this.kv*.7),this.kv=0)})}px(){return this.view.st.floorPx*Math.max(.8,Math.min(1.2,this.view.cam.zoom))}speed(t){let e=this.log;if(e.length<2)return 0;let n=e[0],s=e[e.length-1],a=Math.max(8,s[0]-n[0])/1e3;return-(s[1]-n[1])/this.px()/a}frame(t){if(this.keys){let e=this.keys===2?0:this.keys*8.5;this.kv+=(e-this.kv)*Math.min(1,t*7),this.on.move(this.kv*t,this.kv)}}};var El={ding:[.25921,2],dong:[2.31921,1.63],open:[4.00921,.56],close:[4.62921,.5],step:[5.18921,.12],tick:[5.36921,.03499],groan:[5.4642,1.74998],thud:[7.27417,.55],crash:[7.88417,2.2],boing:[10.14417,.95],brake:[11.15417,.72],thump:[11.93417,.34],splat:[12.33417,.65],coin:[13.04417,.61499],yank:[13.71916,2.49998],boom:[16.27914,3.29998],express:[19.63912,2.36],fart:[22.05912,.62],ring:[22.73912,1.58],hang:[24.37912,.13],tock:[24.56912,.06],hot:[24.68912,.25],front:[24.99912,2.1],item:[27.15912,1.72499],nope:[28.9441,.25],lighter:[29.2541,2.3],heard:[31.6141,3.49998],bark:[35.17408,.48],honk:[35.71408,.5],missed:[36.27408,.34],held:[36.67408,1.16998],stairs:[37.90406,4.7776],foot:[42.74166,.92],week:[43.72166,3.92],clear:[47.70166,2.56998],lostsad:[50.33163,4.42],steal:[54.81163,.36],moon:[55.23163,5.8],v0:[61.09163,.11499],v1:[61.26662,.11499],v2:[61.44161,.11499],v3:[61.6166,.11499],v4:[61.79159,.11499],v5:[61.96658,.11499],v6:[62.14156,.11499],v7:[62.31655,.11499],v8:[62.49154,.11499],v9:[62.66653,.11499],v10:[62.84152,.11499],v11:[63.01651,.11499],v12:[63.1915,.11499],v13:[63.36649,.11499],v14:[63.54147,.11499],v15:[63.71646,.11499],wind:[63.99145,3.2,1],motor:[67.45145,3.2,1],crowd:[70.91145,4.59998,1],hush:[75.77143,6,1],_click:.009070294784580499};var Al={middle:121.9047619048,above:60.9523809524,below:60.9523809524},Ac=.25,Rc={middle:.62,above:.66,below:.5},ea=i=>i<0?0:i>1?1:i,ps=(i,t,e)=>(e=ea((e-i)/(t-i)),e*e*(3-2*e)),Ax=[0,2,5,7,9,12,14,17,19,21,24],Rx=[0,3,5,7,10,12,15,17,19,22,24],Rl=i=>Math.pow(2,i/12),Il=class{constructor(t){this.set=t||{},this.raw={},this.buf={},this.src={},this.vol={},this.beds={},this.last={},this.now={},this.speech=new Map,this.off=0,this.ctx=null;let e=()=>this.unlock();for(let n of["pointerup","touchend","mousedown","keydown","click"])addEventListener(n,e,{capture:!0,passive:!0})}async load(t){this.base=t;for(let e of["sfx","middle","above","below"])await this.fetch(e)}async fetch(t){for(let e=1;e<5;e++)try{let n=await fetch(Ja(this.base,`audio/${t}.m4a`));if(!n.ok)throw 0;this.raw[t]=await n.arrayBuffer(),this.ctx&&await this.decode(t);return}catch{await new Promise(n=>setTimeout(n,900*e))}}unlock(){if(!this.ctx){let t=window.AudioContext||window.webkitAudioContext;if(!t)return;try{navigator.audioSession&&(navigator.audioSession.type="ambient")}catch{}try{this.ctx=new t({latencyHint:"interactive"})}catch{return}this.build();for(let e of Object.keys(this.raw))this.decode(e)}this.ctx.state!=="running"&&!this.asleep&&this.ctx.resume?.().catch(()=>{})}build(){let t=this.ctx,e=(a,r)=>{let o=t.createGain();return o.gain.value=a,o.connect(r),o},n=(a,r,o,l=.7)=>{let h=t.createBiquadFilter();return h.type=a,h.frequency.value=r,h.Q.value=l,h.connect(o),h},s=t.createDynamicsCompressor();s.threshold.value=-14,s.knee.value=12,s.ratio.value=4,s.attack.value=.004,s.release.value=.2,s.connect(t.destination),this.out=e(1.12,s),this.mus=e(this.set.music===0?0:1,this.out),this.fx=e(this.set.sound===0?0:1,this.out),this.lp=n("lowpass",19e3,this.mus),this.tel=n("highpass",480,n("lowpass",2700,e(1.9,this.fx),1.2),.9);for(let a in Al)this.vol[a]=e(0,this.lp)}decode(t){let e=this.raw[t];return!e||this.buf[t]?Promise.resolve():(delete this.raw[t],new Promise((n,s)=>this.ctx.decodeAudioData(e,n,s)).then(n=>{if(this.buf[t]=n,t==="sfx"){let s=n.getChannelData(0),a=0,r=0;for(let o=0,l=n.sampleRate*.2;o<l;o++){let h=Math.abs(s[o]);h>a&&(a=h,r=o)}this.off=a>.1?r/n.sampleRate-El._click-7e-5:0;for(let o of["wind","motor","crowd","hush"])this.bed(o);this.opened&&performance.now()-this.opened<2600&&(this.opened=0,this.doors())}else Al[t]?this.start(t):t==="ending"&&this.onEnding?.()},()=>{}))}start(t){let e=this.ctx,n=e.createBufferSource();n.buffer=this.buf[t],n.loop=!0,n.loopStart=Ac,n.loopEnd=Ac+Al[t],n.connect(this.vol[t]);let s=e.currentTime+.06;this.t0===void 0&&(this.t0=s),n.start(s,Ac+(s-this.t0)%Al[t]),this.src[t]=n,this.all=!!(this.src.middle&&this.src.above&&this.src.below)}bed(t){let e=this.ctx,n=El[t],s=e.createBufferSource(),a=e.createGain();s.buffer=this.buf.sfx,s.loop=!0,s.loopStart=n[0]+this.off,s.loopEnd=n[0]+this.off+n[1],a.gain.value=0,s.connect(a),a.connect(this.fx),s.start(0,s.loopStart),this.beds[t]={s,g:a}}hit(t,e=1,n=1,s=0,a=0,r=this.fx){let o=El[t],l=this.buf.sfx,h=this.ctx;if(!o||!l||h?.state!=="running"||this.set.sound===0||e<.012)return null;let c=h.createBufferSource(),f=h.createGain();if(c.buffer=l,c.playbackRate.value=n,f.gain.value=e,c.connect(f),a&&h.createStereoPanner){let d=h.createStereoPanner();d.pan.value=Math.max(-1,Math.min(1,a)),f.connect(d),d.connect(r)}else f.connect(r);return c.start(h.currentTime+s,Math.max(0,o[0]+this.off),o[1]),c}queue(t,e){let n=this.ctx?.currentTime||0,s=Math.max(n,(this.last[t]||0)+e);return this.last[t]=s,s-n}doors(){this.hit("open",.6,.55),this.hit("ding",.5,1,.1),this.hit("close",.3,.7,.55)}voice(t,e){if(t.vo)return t.vo;let n=" "+(t.look||"")+" ",s=(js(t.name+t.age)>>>0)%1e3/1e3,a=/^ (kid|baby)/.test(n),r=/^ f/.test(n),o=a?1.75+s*.2:r?1.24+s*.32:.76+s*.26;return/ big | huge /.test(n)&&(o*=.9),/ wrinkles /.test(n)&&(o*=r?.93:1.05),t.vo={r:o,gap:(/ wrinkles /.test(n)?.094:.08)*(t.tag==="fast"?.62:1),dog:/^ dog/.test(n)}}hushUp(t){let e=this.speech.get(t);if(e){for(let n of e)try{n.stop()}catch{}this.speech.delete(t)}}talk(t,e,n,s={}){if(!this.ctx||this.set.sound===0||!this.buf.sfx||t[0]==="("||!/[a-z]/i.test(t))return;let a=s.key??0,r=this.ctx.currentTime;this.hushUp(a);for(let[p,u]of this.speech)u.end<r&&this.speech.delete(p);if(this.speech.size>3&&!s.first)return;let o=t.replace(/[“”"]/g,"").split(/\s+/).slice(0,22),l=/[A-Z]{3}/.test(t),h=[],c=s.at||0,f=0,d=Math.max(3,o.length);o.forEach((p,u)=>{let y=p.toLowerCase().replace(/[^a-z0-9’']/g,""),m=Math.max(1,Math.min(4,Math.round(y.length/2.7))),g=u===o.length-1;if(y)for(let M=0;M<m;M++){let E=((y.charCodeAt(M*2%y.length)||97)*7+(y.charCodeAt((M*2+1)%y.length)||98)*3)%16,b=e.r*(s.pitch||1)*(1.06-.14*u/d)*(.975+Math.random()*.05);g&&M===m-1&&(b*=/\?/.test(p)?1.26:.9),l&&(b*=1.12);let w=this.hit("v"+E,n*(l?1.35:1)*(M?.85:1),b,c,s.pan||0,s.to||this.fx);if(w&&h.push(w),c+=e.gap*(s.slow||1),++f>40)return}c+=e.gap*(/[.!?…]$/.test(p)?2.6:/[,;:]$/.test(p)?1.5:.45)}),h.end=r+c,this.speech.set(a,h)}event(t,e){if(t.type==="open"&&(this.opened=performance.now()),!this.ctx||!this.buf.sfx)return;let n=t.p,s=Math.random,a=e.lift.y,r=c=>1/(1+Math.pow(Math.max(0,Math.abs((c??0)-a)-.2)*1.15,2)),o=c=>c?c.st==="ride"||c.st==="board"?1:r(c.y??c.f):1,l=this.hit.bind(this),h=(c=.06)=>1-c+s()*c*2;switch(t.type){case"open":this.opened=0,this.doors();break;case"grab":l("tick",.05,.7);break;case"dock":{if(!t.moved)break;let c=t.f<0?Rx:Ax,f=c[Math.min(c.length-1,Math.max(0,t.chain-1))],d=Math.max(0,e.total);l("open",.15,h(),.015),l("thud",Math.min(.5,.06+Math.abs(t.peak||0)*.01+d*.05),1.15-Math.min(.35,d*.06)),t.perfect?(l("ding",.46,Rl(f)),t.chain>4&&l("ding",.17,Rl(f+7),.045),t.chain>7&&l("ding",.15,Rl(f+12),.09)):l("dong",.22,t.f<0?.84:1);break}case"leave":l("close",.13,h());break;case"pass":l("tick",.06+Math.min(.09,Math.abs(t.v)*.006),Math.pow(1.035,a));break;case"brake":l("brake",Math.min(.55,.08+Math.abs(t.v)*.022),1.1-Math.min(.3,Math.max(0,e.total)*.05));break;case"board":{let c=Math.max(0,n.w);l("step",.17,h(.1),0,-.1),n.d==="soup"&&l("bark",.5,1.05,.12),c>.9&&(l("thud",Math.min(.85,.14+c*.1),1.1-Math.min(.45,c*.09)),l("groan",Math.min(.8,.05+c*.13),1.2-Math.min(.55,c*.1),.05)),/clown|goose/.test(n.look||"")&&l("honk",.42,/goose/.test(n.look)?1.15:.9,.15);break}case"out":l("step",.15,h(.1)*1.1,0,.2);break;case"coin":t.n>0?l("coin",.2,1+Math.min(.45,t.n*.035)+s()*.03,this.queue("coin",.075)):l("steal",.28,.8);break;case"hold":for(let c=0;c<9;c++)l("foot",.16*o(n)*(.4+c*.08),h(.08)*1.1,c*.145,.5);break;case"held":l("held",.3);break;case"rush":l("front",.42,.8),l("front",.42,.8,.13);for(let c=0;c<16;c++)l("foot",.05+.012*c,.85+s()*.4,.25+c*.11+s()*.05,.5);break;case"missed":l("missed",.38);break;case"call":l("hot",.13,.75);break;case"fetch":l("hot",.3,1.12);break;case"tap":l("tick",.3,1.3);break;case"trap":l("open",.5,1.4),l("boing",.55,.8,.05);break;case"thump":l("thump",.9,h(.1));{let c=this.voice(n,e);c.dog||l("v0",.42,c.r*1.35*e.S.pitch,.03)}break;case"splat":l("splat",.6*Math.max(.25,r(e.s.lo)),h(.1));break;case"crash":l("crash",Math.min(1.15,.3+t.hit*.045),h(.08));break;case"boing":l("boing",.75,h(.05));break;case"climbin":case"caught":l("thud",.4,1.1),l("held",.34,1,.1);break;case"climb":l("foot",.22*o(n),.8),l("foot",.22*o(n),.9,.2);break;case"fall":l("missed",.24*Math.max(.3,o(n)),.8);break;case"yank":l("yank",.55);break;case"boom":l("boom",1.25),this.ears=2.6;break;case"express":l("express",.7);break;case"expressend":l("dong",.22,.7);break;case"party":l("clear",.34,1.12);break;case"crowd":l("hot",.45,.9),l("hot",.45,.9,.14);break;case"calm":l("held",.22,.9);break;case"ring":l("ring",.45);break;case"phone":this.talk(t.text,t.who==="up"?{r:1.3,gap:.084}:{r:.86,gap:.082},.4,{key:"phone",at:t.delay,to:this.tel,first:1});break;case"hangup":l("hang",.35);break;case"say":{if(!n||e.hush>.3&&n===e.speaker)break;let c=this.voice(n,e);if(c.dog){/^\(/.test(t.text)||l("bark",.45*o(n));break}let f=n.st==="ride"||n.st==="board",d=n.st==="far";this.talk(t.text,c,(e.fin?.42:f?.24:.2*o(n))*(d?.35+.65*ea(1+(n.z||0)/64):1),{key:n.uid,pitch:e.S.pitch,slow:e.fin?1.25:1,pan:f?0:.3,first:!!n.story});break}case"talk":{let c=this.voice(n,e);if(c.dog)break;this.talk(e.talkOf(n)[t.i],c,.4,{key:n.uid,pitch:e.S.pitch*.97,slow:1.18/Math.max(1,e.S.talk*.7),first:1});break}case"guy":this.talk(t.text,{r:.84,gap:.1},.42,{key:"guy",first:1,slow:1.2});break;case"operator":this.talk(t.text,{r:.98,gap:.085},.34,{key:"op",first:1});break;case"lighter":l("lighter",Math.min(.55,.14+(t.from-t.to)*.18),1.1-Math.min(.25,t.from*.05));break;case"heard":l("heard",.4);break;case"saved":case"found":l("heard",.46);break;case"soupjoy":for(let c=0;c<7;c++)l("bark",.5,1.02+s()*.16,.15+c*.27+s()*.06);break;case"park":l("heard",.5),l("bark",.45,1.1,.5),l("bark",.45,1.15,.8);break;case"steal":l("steal",.24,h(.1));break;case"sold":l("coin",.3,.7);break;case"fart":l("fart",.4,.8+s()*.5);break;case"pace":l("tock",.22,.6),l("tock",.18,.55,.16);break;case"moon":l("moon",.6);break;case"item":l("item",.55);break;case"secret":l("groan",.8,.6),l("groan",.7,.5,.5),l("thud",.6,.7,.2),l("thud",.8,.6,1.5),l("moon",.4,1,1.5);break;case"secretend":l("groan",.6,.7),l("thud",.7,.8,.6);break;case"nope":l("nope",.4);break;case"bell":l("front",.45);break;case"spare":l("brake",.5,.8),l("clear",.4,.9,.5);break;case"stairs":l("stairs",.95,1),t.last||(this.stop=1,l("hot",.5,.6));for(let c of[...this.speech.keys()])this.hushUp(c);break;case"lost":l("lostsad",.55,1,.5);break;case"clear":e.night?.ending||l("clear",.5);break;case"week":l("week",.5,1,1.8);break;case"night":this.stop=0,(e.s.week>1||e.s.night>0)&&l("front",.28,.75);break;case"offer":this.stop=0;break;case"rozin":l("step",.4),l("foot",.4,1.1,.3);break;case"letgo!":l("lighter",.5,.8);break;case"top":l("ding",.46,1),l("open",.3,.8,.1);break;case"rozoff":for(let c=0;c<9;c++)l(c%2?"foot":"step",.26,c%2?1.15:1,.3+c*.36,.1+c*.05);break;case"stepout":for(let c=0;c<6;c++)l("foot",.32,h(.05),.3+c*.36,-.1+c*.04);break;case"hat":l("held",.3);break}}update(t,e,n){let s=this.ctx;if(!s||s.state!=="running"||(this.alarm(t,n),this.shoes(t,n),this.ears>0&&(this.ears-=n),(this.ut=(this.ut||0)-n)>0))return;this.ut=.05;let a=s.currentTime,r=t.lift.y,o=t.night,l=o?.kind==="door"&&t.phase!=="after"?o.stage??0:0,h=t.hush,c=Math.abs(t.lift.v),f=(x,T,C,R=.07)=>{Math.abs((this.now[x]??1e9)-C)<Math.max(.002,Math.abs(C)*.004)||(this.now[x]=C,T.setTargetAtTime(C,a,R))},d=ps(-.22,-.92,r),p=ps(.32,1.5,r),u=Math.sqrt(Math.max(0,1-d-p)),y=1,m=19e3,g=1;d=Math.sqrt(d),p=Math.sqrt(p),t.opened||(y=0),h>0&&(y*=1-.62*h,m=19e3*Math.pow(.045,h)),this.muffled&&(y*=.55,m=Math.min(m,620)),this.ears>0&&(m=Math.min(m,240+Math.max(0,1.6-this.ears)*3e3),y*=.6),t.express>0?g=Rl(2):t.crowdT>0&&t.phase==="night"&&!t.fin&&(g=1+.055*ea(t.crowdT/(t.crowdLim||13))),(this.stop||t.phase==="over")&&(y=0,g=.4,m=500),l>=2&&(d=0,u=Math.sqrt(1-ea(p*p))),l===3&&(y*=1-ps(3,15,o.hold_||0)),l===4&&(y=0),(l===5||l===6)&&(u=0,p=1,y=.1+.34*ps(8,16,o.i??0)),l===7&&(u=0,p=1,y=.44+.56*ps(0,4,r)),(l===8||l===9)&&(u=0,p=1,y=.55,m=9e3),(l>=10||this.singing)&&(y=0);let M=this.stop?.22:l>=2?.8:.09;if(f("m",this.vol.middle.gain,u*y*Rc.middle,M),f("a",this.vol.above.gain,p*y*Rc.above,M),f("b",this.vol.below.gain,d*y*Rc.below,M),f("f",this.lp.frequency,m,this.stop?.3:.1),this.all)for(let x in this.src)f("r"+x,this.src[x].playbackRate,g,this.stop?.35:.12);let E=this.beds;if(!E.wind)return;let b=t.people?t.people.reduce((x,T)=>x+(T.f===0&&(T.st==="wait"||T.st==="come")?1:0),0):0,w=t.opened?1:0,v=1/(1+Math.pow(Math.max(0,Math.abs(r)-.3)*1.1,2));f("w",E.wind.g.gain,w*(ps(3.4,6.2,r)*.12*(t.s.hi>=6?1:0)+ps(9,24,c)*.28+(l===7?.12:0)),.25),f("mo",E.motor.g.gain,w*(c>.05?Math.min(.17,.03+c*.009+Math.max(0,t.total)*.012):0)*(1-h*.7),.06),f("mr",E.motor.s.playbackRate,.7+Math.min(1.5,c*.055),.08),f("c",E.crowd.g.gain,w*(this.stop||o?.gone?0:Math.min(1,b/7)*.16*v*(1-h*.85)),.3),f("h",E.hush.g.gain,Math.max(h*.2,l>=4&&l<=6?.18:0),.25)}alarm(t,e){if(!(t.crowdT>0)||t.phase!=="night"||t.stairsing||t.fin||t.night?.nofail&&t.night.stage!==3||t.night?.gone){this.at=0;return}if(this.at=(this.at||0)-e,this.at>0)return;let n=ea(t.crowdT/(t.crowdLim||13));this.at=n>.72?.5:1,this.tt=!this.tt,this.hit("tock",.16+n*.42,(this.tt?1:.84)*(1+n*.35)),n>.72&&this.hit("hot",.1+(n-.72)*.8,1)}shoes(t,e){let n=t.night,s=n?.roz;if(!s||n.stage!==3||!s.v||(this.st=(this.st||0)-e,this.st>0))return;this.st=.34,this.sf=!this.sf;let a=ea(1+s.z/64);this.hit(this.sf?"foot":"step",(.06+.6*a*a)*(n.gone?1:.6),this.sf?1.16:.95,0,.55-.3*a)}prep(){!this.buf.ending&&!this.raw.ending&&!this.prepping&&(this.prepping=1,this.fetch("ending"))}sing(){this.singing=!0,this.sang=performance.now()/1e3+.1,this.voiced=!1;let t=()=>{let e=this.ctx;if(!this.singing||this.voiced||!this.buf.ending||!e)return;this.voiced=!0;let n=e.createBufferSource(),s=e.createGain(),a=Math.max(0,performance.now()/1e3-this.sang);n.buffer=this.buf.ending,s.gain.value=1e-4,s.gain.setTargetAtTime(.92,e.currentTime,a>.3?.4:.02),n.connect(s),s.connect(this.mus);let r=a?0:this.sang-performance.now()/1e3;n.start(e.currentTime+r,a),this.song={s:n,g:s,t0:e.currentTime+r-a}};this.onEnding=t,t(),this.prep()}get songT(){if(!this.singing)return 0;if(!this.song||this.ctx.state!=="running")return performance.now()/1e3-this.sang;let t=Math.min(.5,this.ctx.outputLatency||this.ctx.baseLatency||0);return this.lag=this.lag===void 0?t:this.lag+(t-this.lag)*.02,this.ctx.currentTime-this.song.t0-this.lag}unsing(){if(this.song){let{s:t,g:e}=this.song,n=this.ctx.currentTime;e.gain.cancelScheduledValues(n),e.gain.setTargetAtTime(0,n,.35),setTimeout(()=>{try{t.stop()}catch{}this.buf.ending=null},1800)}this.singing=!1,this.song=null,this.prepping=0}settings(t){if(this.set=t,!this.ctx)return;let e=this.ctx.currentTime;this.mus.gain.setTargetAtTime(t.music===0?0:1,e,.05),this.fx.gain.setTargetAtTime(t.sound===0?0:1,e,.05),t.sound!==0&&this.hit("ding",.3)}muffle(t){if(this.muffled=t,this.ut=0,t)for(let e of[...this.speech.keys()])this.hushUp(e)}sleep(t){this.asleep=t,this.ctx&&(t?this.ctx.suspend?.().catch(()=>{}):this.ctx.resume?.().catch(()=>{}))}};var Ic="qualiacology.deadlift.v1";function dd(){try{let i=JSON.parse(localStorage.getItem(Ic)||"null");return i&&i.s&&i.s.v===1?i:null}catch{return null}}function fd(i){try{localStorage.setItem(Ic,JSON.stringify(i))}catch{}}function pd(){try{localStorage.removeItem(Ic)}catch{}}var Cx={6:"The roof",5:"Everything you ever lost",4:"Choir practice",3:"The dog park",2:"Brunch",1:"The good living room","-1":"Orientation","-2":"Returns","-3":"The office","-4":"The party","-5":"Open mic","-6":"Downstairs\u2019 place"},md=i=>String(i).replace(/[&<>]/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;"})[t]),Cl=class{constructor(t,e,n,s){this.hud=t,this.G=e,this.s=n,this.on=s,this.e=document.createElement("div"),this.e.className="sheet",this.e.tabIndex=-1,this.e.setAttribute("role","dialog"),this.e.setAttribute("aria-label","Menu"),t.root.appendChild(this.e),addEventListener("keydown",a=>{a.key==="Escape"&&(this.isOpen?this.close():this.open())})}open(){this.isOpen=this.hud.menuOpen=!0,this.on.pause(!0),this.main(),this.e.classList.add("on"),this.e.tabIndex=0,this.e.focus({preventScroll:!0})}close(){this.isOpen=this.hud.menuOpen=!1,this.e.classList.remove("on"),this.e.tabIndex=-1,document.getElementById("c")?.focus({preventScroll:!0}),this.on.keep(),this.on.pause(!1)}html(t){this.e.innerHTML="<div>"+t+"</div>",this.e.scrollTop=0;for(let e of this.e.querySelectorAll("[data-a]"))e.onclick=()=>this.act(e.dataset.a)}main(){let t=this.s.set,e=(n,s=1)=>n??s?"on":"off";this.html(`<h1>DEADLIFT</h1><button class="go" data-a="close">Keep going</button>
      <button class="bt" data-a="dir"><span>The directory<small>Everyone you\u2019ve carried, and where you left them</small></span><em>${this.s.residents.length}</em></button>
      <button class="bt" data-a="sound"><span>Sound</span><em>${e(t.sound)}</em></button><button class="bt" data-a="music"><span>Elevator music</span><em>${e(t.music)}</em></button>
      <button class="bt" data-a="buzz"><span>Vibration</span><em>${e(t.buzz)}</em></button>
      <button class="bt" data-a="easy"><span>They can wait<small>The lobby gives you twice as long</small></span><em>${e(t.easy,0)}</em></button>
      <button class="bt" data-a="left"><span>Left thumb<small>Moves the floor buttons out of the way</small></span><em>${e(t.left,0)}</em></button>
      <button class="bt" data-a="reset"><span>Start the whole job over</span><em></em></button>
      <p class="sm">${this.s.best>2?`${this.s.streak||0} night${this.s.streak===1?"":"s"} without the stairs. Your best is ${this.s.best}.<br>`:""}Put it on your home screen and it works with no signal, so you can play it in an elevator.</p>`)}act(t){let e=this.s.set;if(t==="close")return this.close();if(t==="dir")return this.directory();if(t==="main")return this.main();if(t==="reset")return this.html('<h1>All of it?</h1><p>Everybody you\u2019ve carried, every week, gone.</p><p>&nbsp;</p><button class="go" data-a="main">No, keep it</button><button class="bt" data-a="reset!"><span>Yes. From the first night.</span><em></em></button>');if(t==="reset!")return this.on.reset();t==="easy"||t==="left"?e[t]=e[t]?0:1:e[t]=e[t]??1?0:1,t==="buzz"&&e.buzz&&this.on.buzz(20),this.on.snd.settings?.(e),this.main()}directory(){let t={};for(let s of this.s.residents)(t[s.f]=t[s.f]||[]).push(s);let e=s=>Xn.find(a=>a.id===s)||wn[s]||Ce[s],n='<button class="x" data-a="main" aria-label="Back">\xD7</button><h1>Directory</h1>';for(let s=this.s.hi;s>=this.s.lo;s--){if(!s)continue;let a=(t[s]||[]).slice().reverse();n+=`<h2>${s>0?"\u25B2":"\u25BC"} ${Math.abs(s)} &nbsp;${Cx[s]}</h2>`+(a.length?a.map(r=>{let o=e(r.d);return o?`<div class="who"><b>${md(o.name2||o.name)}${o.age?", "+o.age:""}</b><p>${md(o.how||"")}</p></div>`:""}).join(""):"<p>Nobody yet.</p>")}this.html(n)}};var ir={bpm:126,lines:[[[7.619,.476,"One"],[8.095,.476,"shoe"],[8.571,.714,"on,"],[9.286,.238,"half"],[9.524,.238,"a"],[9.762,.238,"ba-"],[10,.238,"gel"],[10.238,.238,"in"],[10.476,.238,"my"],[10.714,1.19,"mouth,"]],[[14.762,.238,"I"],[15,.238,"was"],[15.238,.476,"run-"],[15.714,.238,"ning"],[15.952,.238,"like"],[16.19,.238,"the"],[16.429,.476,"build-"],[16.905,.238,"ing"],[17.143,.238,"was"],[17.381,.238,"the"],[17.619,.476,"last"],[18.095,.238,"train"],[18.333,.238,"head-"],[18.571,.238,"ed"],[18.81,1.19,"south."]],[[22.381,.238,"And"],[22.619,.238,"I"],[22.857,.476,"hol-"],[23.333,.238,"lered,"],[23.571,.714,"\u201CHold"],[24.286,.238,"the"],[24.524,.714,"door!\u201D"]],[[25.476,.238,"and"],[25.714,.238,"you"],[25.952,.476,"looked"],[26.429,.238,"right"],[26.667,.476,"at"],[27.143,.238,"me,"],[27.381,1.19,"babe,"]],[[30,.238,"and"],[30.238,.238,"you"],[30.476,.476,"pushed"],[30.952,.238,"the"],[31.19,.238,"oth-"],[31.429,.238,"er"],[31.667,.476,"but-"],[32.143,.238,"ton,"],[32.619,.238,"and"],[32.857,.238,"you"],[33.095,.476,"did"],[33.571,.238,"that"],[33.81,.238,"lit-"],[34.048,.238,"tle"],[34.286,1.429,"face."]],[[37.857,.238,"So"],[38.095,.714,"thank"],[38.81,.238,"you,"],[39.048,.714,"fuck"],[39.762,.238,"you,"],[40,.714,"thank"],[40.714,.714,"you."]],[[41.667,.238,"I"],[41.905,.714,"took"],[42.619,.238,"the"],[42.857,1.905,"stairs."]],[[45.714,.714,"Thank"],[46.429,.238,"you,"],[46.667,.714,"fuck"],[47.381,.238,"you,"],[47.619,.714,"thank"],[48.333,.595,"you."]],[[49.048,.238,"He"],[49.286,.238,"was"],[49.524,.714,"sit-"],[50.238,.238,"ting"],[50.476,1.905,"there,"]],[[52.857,.238,"with"],[53.095,.238,"a"],[53.333,.476,"sand-"],[53.81,.238,"wich"],[54.048,.238,"and"],[54.286,.238,"a"],[54.524,.952,"smile,"]],[[55.952,.238,"on"],[56.19,.238,"the"],[56.429,.476,"sec-"],[56.905,.238,"ond"],[57.143,1.429,"flight."]],[[60.714,.238,"You"],[60.952,.714,"ru-"],[61.667,.238,"ined"],[61.905,.238,"my"],[62.143,.238,"whole"],[62.381,.476,"mor-"],[62.857,.714,"ning,"],[63.81,.238,"and"],[64.048,.238,"you"],[64.286,.714,"gave"],[65,.238,"me"],[65.238,.238,"my"],[65.476,.238,"whole"],[65.714,2.381,"life."]],[[68.095,.238,"He"],[68.333,.238,"said,"],[68.571,.238,"\u201CYou"],[68.81,.238,"want"],[69.048,.714,"half?\u201D"]],[[70,.238,"I"],[70.238,.238,"said,"],[70.476,.238,"\u201CWho"],[70.714,.238,"eats"],[71.19,.238,"on"],[71.429,.238,"the"],[71.667,1.19,"stairs?\u201D"]],[[75.714,.238,"He"],[75.952,.238,"said,"],[76.19,.476,"\u201CPeo-"],[76.667,.238,"ple"],[76.905,.238,"with"],[77.143,.238,"no"],[77.381,.714,"friends,"],[78.333,.238,"and"],[78.571,.476,"peo-"],[79.048,.238,"ple"],[79.286,.238,"with"],[79.524,.238,"no"],[79.762,1.19,"chairs.\u201D"]],[[83.81,.238,"Fif-"],[84.048,.238,"ty--"],[84.286,.238,"one"],[84.524,.952,"years,"],[85.714,.238,"three"],[85.952,.476,"kids,"],[86.667,.238,"two"],[86.905,.476,"dogs,"],[87.619,.476,"one"],[88.333,1.19,"knee,"]],[[90.952,.238,"and"],[91.19,.238,"he"],[91.429,.476,"nev-"],[91.905,.238,"er"],[92.143,.238,"had"],[92.381,.238,"a"],[92.619,.476,"whole"],[93.095,.238,"one."]],[[93.81,.238,"The"],[94.048,.476,"oth-"],[94.524,.238,"er"],[94.762,.238,"half"],[95,.238,"was"],[95.238,1.429,"me."]],[[98.81,.238,"So"],[99.048,.714,"thank"],[99.762,.238,"you,"],[100,.714,"fuck"],[100.714,.238,"you,"],[100.952,.714,"thank"],[101.667,.714,"you."]],[[102.619,.238,"I"],[102.857,.714,"took"],[103.571,.238,"the"],[103.81,1.905,"stairs."]],[[106.667,.714,"Thank"],[107.381,.238,"you,"],[107.619,.714,"fuck"],[108.333,.238,"you,"],[108.571,.714,"thank"],[109.286,.595,"you."]],[[110,.238,"He"],[110.238,.238,"was"],[110.476,.714,"sit-"],[111.19,.238,"ting"],[111.429,1.905,"there,"]],[[113.81,.238,"with"],[114.048,.238,"a"],[114.286,.476,"sand-"],[114.762,.238,"wich"],[115,.238,"and"],[115.238,.238,"a"],[115.476,.952,"smile,"]],[[116.905,.238,"on"],[117.143,.238,"the"],[117.381,.476,"sec-"],[117.857,.238,"ond"],[118.095,1.429,"flight."]],[[121.667,.238,"You"],[121.905,.714,"ru-"],[122.619,.238,"ined"],[122.857,.238,"my"],[123.095,.238,"whole"],[123.333,.476,"mor-"],[123.81,.714,"ning,"],[124.762,.238,"and"],[125,.238,"you"],[125.238,.714,"gave"],[125.952,.238,"me"],[126.19,.238,"my"],[126.429,.238,"whole"],[126.667,2.381,"life."]],[[129.286,.238,"I"],[129.524,.476,"told"],[130,.238,"it"],[130.238,.238,"at"],[130.476,.238,"the"],[130.714,.476,"par-"],[131.19,.238,"ties,"]],[[132.143,.238,"and"],[132.381,.238,"I"],[132.619,.476,"told"],[133.095,.238,"it"],[133.333,.238,"at"],[133.571,.238,"his"],[133.81,1.429,"grave."]],[[136.667,.238,"\u201CYou"],[136.905,.238,"should\u2019ve"],[137.143,.476,"seen"],[137.619,.238,"the"],[137.857,.714,"hat,\u201D"],[138.571,.238,"I\u2019d"],[138.81,.476,"say."]],[[139.762,.238,"\u201CYou"],[140,.238,"should\u2019ve"],[140.238,.476,"seen"],[140.714,.238,"the"],[140.952,1.429,"face.\u201D"]],[[144.286,.238,"And"],[144.524,.238,"you"],[144.762,.476,"nev-"],[145.238,.238,"er"],[145.476,.238,"knew"],[145.714,.238,"me"],[145.952,.238,"from"],[146.19,.238,"Ad-"],[146.429,.238,"am,"],[146.905,.238,"and"],[147.143,.238,"you"],[147.381,.476,"nev-"],[147.857,.238,"er"],[148.095,.238,"got"],[148.333,.238,"to"],[148.571,1.429,"know"]],[[151.429,.238,"you\u2019re"],[151.667,.238,"the"],[151.905,.238,"rea-"],[152.143,.238,"son"],[152.381,.238,"I\u2019ve"],[152.619,.238,"said"],[153.095,.714,"\u201CYes,\u201D"],[154.048,.238,"and"],[154.286,.238,"\u201CI"],[154.524,.714,"do,\u201D"],[155.476,.238,"and"],[155.714,.238,"\u201CIt\u2019s"],[155.952,.238,"a"],[156.19,.952,"boy,\u201D"]],[[157.619,.238,"and"],[158.095,.476,"\u201CLet"],[158.571,.476,"him"],[159.048,.667,"go.\u201D"]],[[159.762,.238,"So"],[160,.714,"thank"],[160.714,.238,"you,"],[160.952,.714,"fuck"],[161.667,.238,"you,"],[161.905,.714,"thank"],[162.619,.714,"you."]],[[163.571,.238,"I"],[163.81,.714,"took"],[164.524,.238,"the"],[164.762,1.905,"stairs."]],[[167.619,.714,"Thank"],[168.333,.238,"you,"],[168.571,.714,"fuck"],[169.286,.238,"you,"],[169.524,.714,"thank"],[170.238,.595,"you."]],[[171.19,.238,"He\u2019s"],[171.429,.714,"sit-"],[172.143,.238,"ting"],[172.381,1.905,"there,"]],[[174.762,.238,"with"],[175,.238,"a"],[175.238,.476,"sand-"],[175.714,.238,"wich"],[175.952,.238,"and"],[176.19,.238,"a"],[176.429,.714,"smile."]],[[177.619,.238,"He"],[177.857,.238,"saved"],[178.095,.238,"me"],[178.333,.476,"half"],[178.81,.238,"a"],[179.048,1.429,"bite."]],[[182.619,.238,"You"],[182.857,.714,"ru-"],[183.571,.238,"ined"],[183.81,.238,"my"],[184.048,.238,"whole"],[184.286,.476,"mor-"],[184.762,.714,"ning,"],[185.714,.238,"and"],[185.952,.238,"you"],[186.19,.714,"gave"],[186.905,.238,"me"],[187.143,.238,"my"],[187.381,.238,"whole"],[187.619,2.381,"life."]],[[193.333,.238,"You"],[193.571,.238,"can"],[193.81,.476,"let"],[194.286,.714,"go"],[195,1.429,"now."]],[[200.952,.238,"You"],[201.19,.238,"can"],[201.429,.476,"let"],[201.905,2.857,"go."]]],len:214.52};var kx=i=>i.replace(/[&<>]/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;"})[t]),Pl=class{constructor(t,e,n){this.root=t,t.innerHTML='<h1>DEADLIFT</h1><div class="ln"></div><i class="moon"></i><div class="fin"></div><button class="next">Monday</button>',[this.h,this.ln,this.moon,this.fin,this.b]=t.children,this.b.onclick=()=>{this.b.onclick=null,n()},this.i=-1,this.n=e,this.said=0,this.peek=0,t.className="on",this.end=[`You carried ${e.carried} people.`,e.held?`You held the door ${e.held===1?"once":e.held===2?"twice":e.held+" times"}.`:"",e.missed?`You didn\u2019t, ${e.missed===1?"once":e.missed===2?"twice":e.missed+" times"}.`:"You only ever closed it on one person.",e.missed?"That\u2019s fair.":""].filter(Boolean)}show(t){this.i=t;let e=ir.lines[t];if(!e){this.ln.className="ln";return}let n="",s=!1;e.forEach((a,r)=>{let o=a[2],l=o.endsWith("--"),h=!l&&o.endsWith("-")&&o.length>1;(l||h)&&(o=o.slice(0,-1)),s||(n+='<span class="w">'),n+=`<b>${kx(o)}</b>`,s=h||l,s||(n+="</span> ")}),this.ln.innerHTML=n,this.ln.className="ln on",this.e=[...this.ln.querySelectorAll("b")],this.p=this.e.map(a=>{let r=a.offsetWidth/2,o=0,l=a;for(;l&&l!==this.root;)r+=l.offsetLeft,o+=l.offsetTop,l=l.offsetParent;return[r,o]}),this.k=-1}frame(t,e){let n=ir.lines;this.h.style.opacity=t>.4&&t<6.2?1:0;let s=this.i,a=h=>{let c=n[h][n[h].length-1];return c[0]+c[1]};for(;n[s+1]&&t>Math.max(n[s+1][0][0]-1.5,s>=0?Math.min(a(s)+.1,n[s+1][0][0]-.12):-9);)s++;s!==this.i&&this.show(s);let r=n[this.i],o=0;if(r&&this.p?.length){let h=t>a(this.i)+1.4&&!(n[this.i+1]&&n[this.i+1][0][0]-t<1.5);h!==this.over&&(this.over=h,this.ln.className=h?"ln":"ln on"),o=h?0:1;let c=-1;for(;c+1<r.length&&t>=r[c+1][0];)c++;c!==this.k&&(this.k=c,this.e.forEach((b,w)=>{b.className=w<=c?"on":""}));let f=c<0?[this.p[0][0]-46,this.p[0][1]]:this.p[c],d=this.p[Math.min(r.length-1,c+1)],p=c<0?r[0][0]-1:r[c][0],u=c+1<r.length?r[c+1][0]:p+r[c][1],y=Math.max(0,Math.min(1,(t-p)/Math.max(.05,u-p))),m=Math.min(30,12+(u-p)*24),g=c===r.length-1,M=f[0]+(d[0]-f[0])*y,E=f[1]+(d[1]-f[1])*y-(g?0:4*y*(1-y)*m)-13;this.moon.style.transform=`translate(${M.toFixed(1)}px,${E.toFixed(1)}px) translate(-50%,-50%) scale(${g?1:(1-.16*Math.pow(Math.abs(2*y-1),6)).toFixed(3)})`}for(this.mo!==o&&(this.mo=o,this.moon.style.opacity=o);this.said<this.end.length&&t>ir.len-8.5+this.said*1.9;){let h=document.createElement("p");h.textContent=this.end[this.said++],this.fin.appendChild(h)}this.peek=Math.max(0,this.peek-e);let l=t>ir.len-8.5+this.end.length*1.9+.6||this.peek>0;l!==this.bo&&(this.bo=l,this.b.classList.toggle("on",l))}};var sa=i=>document.getElementById(i),na=new URLSearchParams(location.search),gd=document.querySelector("meta[name=assets]")?.content||"./",Cc=na.has("fresh")?null:dd(),We=Cc?.s||zl(),ot=new dr(We,na.has("seed")?{seed:+na.get("seed")}:{}),Md=i=>{sa("wait").innerHTML=`<span style="position:absolute;left:50%;transform:translateX(-50%);width:270px;text-align:center;font:18px/1.35 Jost,sans-serif">${i}</span>`};if(!document.createElement("canvas").getContext("webgl2")||typeof DecompressionStream>"u")throw Md("This browser\u2019s too old for the lift. A newer one should do it."),new Error("no webgl2, or no gzip");var wt=new Sl(sa("ui")),kt=new wl(sa("c"),wt),Ne=new Il(We.set),ms=null,yd=()=>{ms||(ms=document.createElement("label"),ms.style.display="none",ms.setAttribute("aria-hidden","true"),ms.innerHTML='<input type="checkbox" switch tabindex="-1">',document.head.appendChild(ms)),ms.click()},Dx=matchMedia("(pointer: coarse)").matches,Le=i=>{if(We.set.buzz!==0)try{if(navigator.vibrate)navigator.vibrate(i);else if(Dx){let t=Array.isArray(i)?i:[i];if(t[0]>5){yd();let e=0;for(let n=2;n<t.length&&n<7;n+=2)e+=t[n-2]+t[n-1],setTimeout(yd,e)}}}catch{}},_n=!1,ia=!1,kl=null,Hn=null,Pc=null,Lx=new Tl(sa("c"),kt,{down(){if(Ne.unlock(),!(_n||!ia)){if(kt.closed&&(kt.closed=!1,Ne.event({type:"open"},ot)),kt.tour){kt.tour.held=1,kt.tour.v=0;return}ot.phase!=="over"&&(ot.down(),ot.lift.docked===null&&Math.abs(ot.lift.v)>5&&(Ne.event({type:"brake",v:ot.lift.v},ot),Le(12)))}},move(i,t){if(!(_n||!ia)){if(kt.tour)return kt.tourDrag(i,t);ot.move(i,t)}},up(i){if(!(_n||!ia)){if(kt.tour){kt.tour.held=0,kt.tour.free>0&&(kt.tour.v=i*3.2);return}ot.up(i)}},side(i){ot.fin&&ot.fin.stage===9&&(ot.fin.side=Math.max(0,Math.min(1.2,(ot.fin.side||0)+i*2.4)))},tap(i,t){if(_n||!ia)return;if(ot.phase==="after"&&ot.lift.docked===0){let n=kt.pickItem(i,t);if(n>=0)return kc(n)}let e=kt.pick(i,t,ot);e&&ot.tap(e.uid)?(Le(10),kt.figs.get(e.uid)?.bump(-2.5),kt.tour&&(e.wave=1,setTimeout(()=>{e.wave=0},1500))):Hn&&(Hn.peek=5)}});function kc(i){ot.take(i)?(wt.priceTags(ot),Le([12,30,18])):Ne.event({type:"nope"},ot)}function wd(){ot.phase==="after"&&(Ne.event({type:"bell"},ot),ot.s.fails&&ot.pity&&(ot.pity=!1),ot.begin(),Pi())}var xd='<svg viewBox="0 0 44 60" fill="none" stroke="#fff3dc" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M22 6v30M12 16 22 6l10 10"/><circle cx="22" cy="46" r="9" stroke-opacity=".6"/></svg>',Nx='<svg viewBox="0 0 60 44" fill="none" stroke="#fff3dc" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M22 22h32M44 12l10 10-10 10"/><circle cx="10" cy="22" r="9" stroke-opacity=".6"/></svg>';function Ux(i){kt.event(i,ot),Ne.event(i,ot);let t=i.p,e={};switch(i.type){case"open":wt.hintText("");break;case"night":{let n=ot.night;for(let s of n.opened||[]);n.week===1&&n.day===0&&!ot.s.fails||wt.bigText(`<h1>${Bn(n.title||i.name)}</h1>${n.sub?`<p>${Bn(n.sub)}</p>`:n.opened?.length?`<p>${n.opened.length>1?"They added a couple of floors.":"They added a floor."}</p>`:i.night===0&&i.week>1?`<p>Week ${Sd[i.week]||i.week}</p>`:""}`,"",n.sub?3e3:1900),Pi();break}case"rush":wt.clearCards(2.1),wt.bigText(`<h1>${Bn(i.name)}</h1><p>${Bn(i.how)}</p>`,"rush",2300),Le([25,40,25,40,25]);break;case"board":wt.show(t),Le(t.w>1.4?[30,25,45]:t.w>.4?18:8);break;case"say":if(ot.hush>.3&&t===ot.speaker)break;if(ot.fin&&!kt.tour){wt.quiet(i.text,i.t);break}wt.say(t,i.text,i.t);break;case"talk":{let n=ot.talkOf(t)[i.i];wt.confess(t,n,t.sayT);break}case"hushend":wt.hushEnd();break;case"heard":Le(14);break;case"dock":i.moved&&Le(i.perfect?[6,22,10]:9),i.moved&&i.perfect&&i.chain>1&&(kt.st.project(1.45,kt.ly+3.4,0,e),wt.pop(i.free?`no hands \xD7${i.chain}`:`\xD7${i.chain}`,e.x,e.y,"p")),i.buffer>6&&Le(60);break;case"coin":if(i.n>1&&i.at){let n=kt.figs.get(i.at.uid);n&&(kt.st.project(n.mesh.position.x,n.top+.35,0,e),wt.pop("+"+i.n,e.x,e.y))}break;case"out":i.why==="bounty"&&(kt.st.project(4.2,kt.floorY(i.f)+2.3,0,e),wt.pop("finder\u2019s fee",e.x,e.y,"b"));break;case"ring":wt.ring(i.who),Le([40,60,40]);break;case"phone":wt.phoneSay(i.who,i.text,i.delay);break;case"hangup":wt.hang();break;case"express":wt.bigText("<h1>EXPRESS</h1>","x",900),Le([10,20,10,20,30]);break;case"thump":Le(35);break;case"boom":Le([80,40,120]);break;case"crash":Le(90);break;case"crowd":Le([30,50,30]);break;case"spare":wt.bigText(i.id==="umbrella"?"<h1>On the house.</h1><p>Somebody passed out little umbrellas.</p>":"<h1>Doesn\u2019t count.</h1><p>The flight recorder took it.</p>","",2200);break;case"stairs":wt.clearCards(),wt.hushBubbles(),wt.bigText('<h1><span>THEY </span><span style="animation-delay:.16s">TOOK </span><br><span style="animation-delay:.32s">THE </span><span style="animation-delay:.48s">STAIRS</span></h1>',"stairs",i.last?4200:0),wt.hang(),Le([60,80,60,80,160]);break;case"lost":wt.hang(),setTimeout(()=>{wt.bigText("<h1><span>THEY </span><span>TOOK </span><br><span>THE </span><span>STAIRS</span></h1><p>"+(i.streak>4?`After ${i.streak} nights.${i.record?" That\u2019s your best.":""}`:bd(Bx))+"</p>","stairs",0),wt.next.textContent="Monday",wt.next.onclick=zx,wt.next.classList.add("on"),wt.last.next="lost"},600),Pi();break;case"clear":if(ot.night.ending)break;wt.bigText(`<h1>${bd(Fx)}</h1>${ot.s.streak&&ot.s.streak%5===0?`<p>${ot.s.streak} nights without the stairs.</p>`:i.coins?`<p>${i.coins} coins</p>`:""}`,"",1700),wt.hang();break;case"offer":wt.clearCards(),wt.offer(ot,kc,wd),Pi();break;case"item":break;case"gift":{let n=i.ids.map(s=>Oe[s]).filter(Boolean);wt.clearCards(3),wt.bigText(n.length===1?`<h1>${Bn(n[0].name)}</h1><p>${Bn(n[0].does)}</p>`:`<h1>${n.map(s=>Bn(s.name)).join("<br>")}</h1><p>${n.map(s=>Bn(s.does)).join("<br>")}</p>`,"rush",3400),Le([12,30,18,30,40]);break}case"secret":wt.hintText(""),Le([15,40,25,40,35,40,60,40,90]);break;case"week":setTimeout(()=>wt.bigText(`<h1>Monday</h1><p>${Ox[i.week]||"Maintenance took everything off the lift again."}</p>`,"",3400),1900);break;case"operator":wt.say({uid:"op",st:"ride",stay:!0},i.text,2.4);break;case"roz":break;case"rozin":Ne.prep();break;case"rozline":wt.bigOff();break;case"letgo?":break;case"letgo!":wt.hushEnd();break;case"hat":kt.hats();break;case"top":break;case"guy":wt.quiet(i.text,2.4),kt.guyTalk=1.3,kt.guyFace=-.9;break;case"side?":wt.hint.className="hint",setTimeout(()=>{ot.night?.stage!==9||ot.night.outT||(wt.last.hint=null,wt.hintText(Nx),wt.hint.classList.add("side"))},2600);break;case"stepout":wt.hushEnd(),wt.hint.classList.remove("side"),wt.hintText(""),kt.opOut=1;break;case"theend":Hx();break}}var Sd=["","one","two","three","four","five","six","seven","eight","nine","ten"],Ox={2:"Maintenance stripped the car back to code. Every Monday.",3:"Something\u2019s climbing. Several somethings.",4:"Your hat\u2019s crooked.",5:"It\u2019s Todd now."},Fx=["That\u2019s everybody.","Lobby\u2019s empty.","Quiet night.","Clocked out.","All delivered."],Bx=["Every one of them.","You could hear them all the way up.","Somebody said it was good for the heart.","Nobody even complained.","It\u2019s a lot of stairs.","They\u2019ll get there."],bd=i=>i[Math.floor(Math.random()*i.length)],Bn=i=>String(i).replace(/[&<>]/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;"})[t]);function zx(){wt.next.classList.remove("on"),wt.last.next=null,wt.bigOff(),ot.again(),Pi()}function Hx(){let i=ot.s.n;wt.hushEnd(),wt.bigOff(),wt.hushBubbles(),wt.hang(),wt.clearCards(),wt.last.hint=null,wt.hintText(""),Hn=new Pl(sa("credits"),{carried:i.up+i.down,held:i.held+1,missed:i.missed},Gx),Qc(ot),Pi(),kt.startTour(),document.body.classList.add("dawn"),Ne.sing(),navigator.wakeLock?.request("screen").then(t=>{Pc=t}).catch(()=>{})}function Gx(){Hn&&(Ne.unsing(),Pc?.release?.(),Pc=null,document.body.classList.add("fade"),Hn.root.className="",setTimeout(()=>{Hn=null,sa("credits").innerHTML="",kt.endTour(),kt.operator(!0),wt.hushBubbles(),ot.monday(),kl=null,Pi(),document.body.classList.remove("fade","dawn")},900))}var vd=0;function Pi(){na.has("nosave")||fd(ot.freeze())}document.addEventListener("visibilitychange",()=>{document.hidden?(Pi(),ot.up(0),Ne.sleep(!0)):(nr=performance.now(),Ne.sleep(!1))});addEventListener("pagehide",Pi);var nr=performance.now();function Td(i){requestAnimationFrame(Td);let t=Math.max(0,Math.min(.1,(i-nr)/1e3));if(nr=i,!!ia){if(!_n&&!kt.closed){Lx.frame(t),ot.update(t);for(let n of ot.drain())Ux(n);let e=Math.floor(ot.lift.y+.5);kl!==null&&e!==kl&&ot.lift.docked===null&&(Ne.event({type:"pass",v:ot.lift.v},ot),Math.abs(ot.lift.v)<14&&Le(4)),kl=e,(vd+=t)>4&&(vd=0,Pi())}Hn&&kt.tour&&(kt.tour.t=Ne.songT,Hn.frame(Ne.songT,t)),Vx(t),kt.sync(ot,_n?0:t),wt.sync(ot,kt,_n?0:t),Ne.update(ot,kt,t),Wx(t)}}var Ve={ms:16,n:0,was:0,no:0};function Vx(i){if(document.hidden||_n||Ve.no>1||na.has("hq"))return;if(!window.allLoaded){Ve.n=0,Ve.ms=16;return}if(Ve.ms+=(Math.min(60,i*1e3)-Ve.ms)*.04,++Ve.n<110)return;let t=kt.st;if(Ve.was){Ve.ms>Ve.was*.92?(t.quality=Math.min(1,t.quality/.84),t.size(),Ve.no++):Ve.no=0,Ve.was=0,Ve.n=50;return}Ve.ms>20.5&&t.quality>.5&&(Ve.was=Ve.ms,t.quality*=.84,t.size(),Ve.n=0)}var _d=0,zn=We.flags;function Wx(i){if(ot.phase==="title"||kt.closed){_d+=i,wt.hintText(_d>1.6?xd+(We.clock||We.n.up+We.n.down?`<small>${Sn[(ot.phase==="after"?We.night+6:We.night)%7]}${We.week>1?`, week ${Sd[We.week]||We.week}`:""}</small>`:"<small>Sound on, if you can.</small>"):"");return}if(ot.night?.stage===5)return wt.hintText(ot.night.idle>5?"Hold it still.":ot.night.idle>1.1?xd:"");if(ot.fin||ot.night?.stage>=1)return;if(ot.secret)return wt.hintText("");let t="";if(ot.phase==="after"&&ot.lift.docked!==0&&!ot.took)t=ot.lift.y>0?"Somebody left something in the lobby. \u25BC":"Somebody left something in the lobby. \u25B2";else if(ot.phase==="night"){let e=ot.riders().filter(s=>!s.stay),n=ot.lift;n.docked!==null&&n.docked<0&&e.some(s=>s.w>=1&&s.tk>0&&!s.out)&&zn.deal&&!zn.tapped&&(t="Tap somebody to put them off here."),n.docked!==null&&e.some(s=>s.tag==="mime"&&!s.tk)&&n.docked!==0&&!zn.tapped2&&(t="No ticket. Tap to put them off wherever you think."),zn.fetch&&!zn.fetched&&n.docked!==null&&n.docked<0&&ot.people.some(s=>s.st==="home"&&s.f===n.docked&&s.good>0)&&(t="Tap somebody who shouldn\u2019t be here."),!zn.listened&&ot.s.week*7+ot.s.night>=9&&n.docked===null&&n.hand&&Math.abs(n.v)<1&&e.some(s=>s.w>.6)&&(t="Hold it still.")}wt.hintText(t)}var Xx=ot.tap.bind(ot);ot.tap=i=>{let t=ot.people.find(n=>n.uid===i),e=Xx(i);return e&&t?.st==="ride"&&(zn.tapped=1,t.tag==="mime"&&(zn.tapped2=1)),e};addEventListener("resize",()=>{kt.st.size()});var qx=new Cl(wt,()=>ot,We,{pause(i){_n=i,i&&(ot.up(0),Pi()),nr=performance.now(),Ne.muffle(i)},keep:Pi,snd:Ne,buzz:Le,reset(){pd(),location.reload()}});wt.menuB.onclick=()=>{Ne.unlock(),qx.open()};kt.load(gd,()=>{Cc&&ot.thaw(Cc)&&(kt.closed=!0,wt.floors(We.lo,We.hi),ot.phase==="after"&&(kt.offer(ot.offers),wt.offer(ot,kc,wd))),kt.dress(We.items),We.done&&kt.operator(!0),kt.soon.push(...ot.neighbors().sort((i,t)=>Math.abs(i[0].f)-Math.abs(t[0].f)).map(i=>i[2])),document.fonts.ready.then(()=>{kt.tick.mesh.visible=!0;let i=kt.tick.constructor;kt.scene.remove(kt.tick.mesh),kt.tick=new i(72),kt.scene.add(kt.tick.mesh),ia=!0,nr=performance.now(),document.body.classList.add("ready"),window.ready=!0,Ne.load(gd)})},()=>{window.allLoaded=!0}).catch(i=>{console.error(i),Md("The lift\u2019s stuck. Check your connection and try again.")});"serviceWorker"in navigator&&(location.protocol==="https:"||na.has("sw"))&&navigator.serviceWorker.register("sw.js").then(()=>navigator.serviceWorker.ready).then(i=>{let t=setInterval(()=>{window.allLoaded&&(clearInterval(t),i.active?.postMessage("all"))},2e3)}).catch(()=>{});document.fonts.load('20px "Limelight"');document.fonts.load('20px "Gloock"');document.fonts.load('500 14px "Jost"');requestAnimationFrame(Td);
