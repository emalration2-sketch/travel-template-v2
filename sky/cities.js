/* 지금 거기는: 도시 24곳과 네 시간대(새벽·낮·저녁·밤)의 한 문장.
   글은 모두 [한국어, 영어, 일본어, 중국어] 순서. 그림은 sky/city/{id}-{시간대}.webp */
const CITIES = [
  { id:'seoul', lat:37.57, lon:126.98, tz:'Asia/Seoul', name:['서울','Seoul','ソウル','首尔'], say:{
    dawn:['한강 다리 위로 첫 지하철이 건너가요','The first subway is crossing the Han River','漢江の橋を始発の地下鉄が渡ります','首班地铁正驶过汉江大桥'],
    day:['남산 돌담길에 볕이 들었어요','Sunlight has reached the stone walls of Namsan','南山の石垣に日が差しています','阳光照上了南山的石墙'],
    dusk:['떡볶이 가게 앞에 책가방이 줄을 섰어요','School bags are lined up outside the tteokbokki shop','トッポッキの店に学生が並んでいます','炒年糕店门口排着一队背书包的学生'],
    night:['강변 편의점 불빛이 아직 환해요','The riverside corner shop is still lit','川辺のコンビニがまだ明るいです','江边的便利店还亮着灯'] } },
  { id:'tokyo', lat:35.68, lon:139.76, tz:'Asia/Tokyo', name:['도쿄','Tokyo','東京','东京'], say:{
    dawn:['시장 골목에서 하루가 먼저 시작돼요','The day starts first in the market lanes','市場の路地から一日が始まります','一天从市场的小巷开始'],
    day:['공원 벤치마다 도시락이 열렸어요','Lunch boxes are open on every park bench','公園のベンチでお弁当が開きました','公园长椅上，便当都打开了'],
    dusk:['탑에 주황 불이 켜질 시간이에요','The tower is about to turn orange','タワーにオレンジの明かりが灯る頃です','铁塔就要亮起橙色的灯'],
    night:['골목 라멘집에 김이 올라요','Steam rises from a ramen shop in the alley','路地のラーメン屋から湯気が上がります','巷子里的拉面店冒着热气'] } },
  { id:'kyoto', lat:35.01, lon:135.77, tz:'Asia/Tokyo', name:['교토','Kyoto','京都','京都'], say:{
    dawn:['절 마당을 쓰는 빗자루 소리가 나요','Someone is sweeping a temple yard','お寺の庭を掃く音がします','寺院里传来扫地的声音'],
    day:['강가 돌다리를 건너는 사람이 있어요','People are crossing the stepping stones on the river','川の飛び石を渡る人がいます','有人正踩着石头过河'],
    dusk:['탑 뒤로 까마귀가 돌아가요','Crows are flying home behind the pagoda','塔の向こうへカラスが帰っていきます','乌鸦正往塔后归巢'],
    night:['골목 끝 등롱이 하나 켜져 있어요','One lantern is lit at the end of the lane','路地の奥に提灯がひとつ灯っています','巷子尽头亮着一盏灯笼'] } },
  { id:'hongkong', lat:22.30, lon:114.17, tz:'Asia/Hong_Kong', name:['홍콩','Hong Kong','香港','香港'], say:{
    dawn:['첫 배가 항구를 건너가요','The first ferry is crossing the harbour','始発のフェリーが港を渡ります','首班渡轮正驶过海港'],
    day:['빨래가 창밖에서 마르고 있어요','Laundry is drying outside the windows','窓の外で洗濯物が乾いています','窗外晾着的衣服快干了'],
    dusk:['시장 저울이 마지막으로 바빠요','The market scales are having their last rush','市場のはかりが最後のひと仕事です','市场的秤正忙着最后一阵'],
    night:['이층 전차가 불빛 속을 지나가요','A double-decker tram passes through the lights','二階建ての路面電車が光の中を走ります','双层电车穿行在灯光里'] } },
  { id:'singapore', lat:1.29, lon:103.85, tz:'Asia/Singapore', name:['싱가포르','Singapore','シンガポール','新加坡'], say:{
    dawn:['만을 따라 달리는 사람들이 보여요','Runners are out along the bay','湾沿いを走る人たちが見えます','海湾边已有人在晨跑'],
    day:['소나기가 지나가고 길이 반짝여요','A shower has passed and the streets shine','にわか雨が過ぎて道が光っています','阵雨过后，路面闪闪发亮'],
    dusk:['큰 나무 모양 탑에 불이 들어와요','The giant tree towers are lighting up','大きな木の塔に明かりが入ります','巨树造型的高塔亮起了灯'],
    night:['야외 식당 접시 소리가 끊이지 않아요','Plates keep clinking at the open-air food stalls','屋台の皿の音が続いています','露天食阁里碗碟声不断'] } },
  { id:'bangkok', lat:13.74, lon:100.49, tz:'Asia/Bangkok', name:['방콕','Bangkok','バンコク','曼谷'], say:{
    dawn:['강 건너 사원 끝이 먼저 밝아져요','The tip of the temple across the river brightens first','川向こうの寺院の先が先に明るくなります','对岸寺庙的塔尖最先亮起来'],
    day:['긴 배가 물결을 남기고 지나가요','A long boat leaves a trail of ripples','細長い船が波を残して通ります','长尾船划过，留下一道水纹'],
    dusk:['꽃시장에 새 꽃이 들어오고 있어요','Fresh flowers are arriving at the market','花市場に新しい花が届いています','花市正在进新鲜的花'],
    night:['길가 노점에 의자가 하나 비었어요','One stool is free at the street stall','屋台の椅子がひとつ空きました','路边摊刚好空出一张凳子'] } },
  { id:'agra', lat:27.17, lon:78.04, tz:'Asia/Kolkata', name:['아그라','Agra','アーグラ','阿格拉'], say:{
    dawn:['하얀 돔이 분홍빛으로 물들어요','The white dome is turning pink','白いドームがピンクに染まります','白色圆顶染上了粉色'],
    day:['대리석 그늘에서 사람들이 쉬어요','People are resting in the marble shade','大理石の陰で人々が休んでいます','人们在大理石的阴影里歇脚'],
    dusk:['강가에서 물소가 집으로 가요','Buffaloes are walking home along the river','川辺を水牛が家へ帰ります','水牛沿着河边慢慢回家'],
    night:['달빛에 돔 선이 희미하게 보여요','The dome shows faintly in the moonlight','月明かりにドームの線が浮かびます','月光勾出圆顶淡淡的轮廓'] } },
  { id:'dubai', lat:25.20, lon:55.27, tz:'Asia/Dubai', name:['두바이','Dubai','ドバイ','迪拜'], say:{
    dawn:['높은 탑 꼭대기만 먼저 햇빛을 받아요','Only the top of the tall tower has the sun','高い塔の先だけに日が当たっています','只有高塔的塔尖先照到了阳光'],
    day:['모래바람 너머로 바다가 하얘요','The sea looks white beyond the blowing sand','砂ぼこりの向こうの海が白いです','风沙那头的海面一片发白'],
    dusk:['더위가 식어서 사람들이 나와요','The heat is fading and people come outside','暑さがやわらいで人が出てきます','暑气渐退，人们走出了家门'],
    night:['사막 쪽 하늘에는 별이 더 많아요','There are more stars on the desert side','砂漠のほうの空は星が多いです','沙漠那边的天空星星更多'] } },
  { id:'istanbul', lat:41.01, lon:28.98, tz:'Europe/Istanbul', name:['이스탄불','Istanbul','イスタンブール','伊斯坦布尔'], say:{
    dawn:['갈매기가 첫 배를 따라가요','Seagulls are following the first ferry','カモメが始発の船を追っています','海鸥追着首班渡船'],
    day:['다리 위에 낚싯대가 줄지어 있어요','Fishing rods line the bridge','橋の上に釣り竿が並んでいます','桥上排满了钓竿'],
    dusk:['갈매기가 빵 조각을 공중에서 받아먹어요','Gulls are catching bread in mid-air','カモメがパンを空中で受け取ります','海鸥在半空接住了面包'],
    night:['고양이가 가게 앞에서 자리를 잡았어요','A cat has settled in front of a shop','猫が店先に落ち着きました','一只猫在店门口安顿下来'] } },
  { id:'cairo', lat:30.01, lon:31.21, tz:'Africa/Cairo', name:['카이로','Cairo','カイロ','开罗'], say:{
    dawn:['피라미드 한쪽 면만 밝아졌어요','Only one side of the pyramid is bright','ピラミッドの片面だけが明るくなりました','金字塔只有一面亮了起来'],
    day:['과일 가게가 차양을 내렸어요','The fruit shop has pulled down its awning','果物屋が日よけを下ろしました','水果店放下了遮阳篷'],
    dusk:['골목마다 튀김 냄새가 올라와요','The lanes smell of frying falafel','路地から揚げ物の匂いがします','小巷里飘来炸豆丸子的香味'],
    night:['강바람이 불어 테라스가 가득 찼어요','A river breeze has filled the terraces','川風が吹いてテラスが満席です','河风一吹，露台坐满了人'] } },
  { id:'athens', lat:37.97, lon:23.72, tz:'Europe/Athens', name:['아테네','Athens','アテネ','雅典'], say:{
    dawn:['언덕 위 기둥 사이로 빛이 들어와요','Light is coming through the columns on the hill','丘の上の柱の間から光が差します','晨光从山丘的石柱间透出来'],
    day:['올리브나무 그늘이 짧아졌어요','The shade of the olive trees has grown short','オリーブの木陰が短くなりました','橄榄树的影子变短了'],
    dusk:['돌이 하루치 볕을 돌려주고 있어요','The stones are giving back the day’s warmth','石が一日分の日差しを返しています','石头正散发着一天积攒的余温'],
    night:['언덕이 도시 위에 떠 있는 것 같아요','The hill seems to float above the city','丘が街の上に浮かんでいるようです','山丘仿佛漂浮在城市上空'] } },
  { id:'capetown', lat:-33.92, lon:18.42, tz:'Africa/Johannesburg', name:['케이프타운','Cape Town','ケープタウン','开普敦'], say:{
    dawn:['산 위가 식탁처럼 평평하게 드러나요','The mountain appears, flat as a table','山がテーブルのように平らに現れます','山顶像餐桌一样平整地显露出来'],
    day:['구름이 산을 식탁보처럼 덮었어요','Clouds cover the mountain like a tablecloth','雲がテーブルクロスのように山を覆います','云像桌布一样盖住了山顶'],
    dusk:['항구 식당이 불을 하나씩 켜고 있어요','Harbour restaurants are lighting up one by one','港の食堂がひとつずつ灯りをつけます','港口的餐馆一家家亮起了灯'],
    night:['바다 두 개가 만나는 쪽이 캄캄해요','It is pitch dark where the two oceans meet','二つの海が出会うほうは真っ暗です','两片大洋交汇的方向漆黑一片'] } },
  { id:'rome', lat:41.90, lon:12.48, tz:'Europe/Rome', name:['로마','Rome','ローマ','罗马'], say:{
    dawn:['광장 분수 소리만 들려요','Only the fountain in the square can be heard','広場の噴水の音だけが聞こえます','广场上只听得见喷泉声'],
    day:['젤라토가 손보다 빨리 녹아요','The gelato melts faster than you can eat it','ジェラートが食べるより早く溶けます','冰淇淋化得比吃得还快'],
    dusk:['우산 모양 소나무가 까맣게 보여요','The umbrella pines have turned to silhouettes','傘の形の松が影になりました','伞形的松树变成了剪影'],
    night:['돌길에 발소리가 크게 울려요','Footsteps echo on the cobblestones','石畳に足音が響きます','石板路上脚步声格外响'] } },
  { id:'paris', lat:48.86, lon:2.35, tz:'Europe/Paris', name:['파리','Paris','パリ','巴黎'], say:{
    dawn:['빵집 앞에 벌써 두 사람이 섰어요','Two people are already waiting at the bakery','パン屋の前にもう二人並んでいます','面包店门口已经排了两个人'],
    day:['강가에 책 상자가 열렸어요','The book stalls are open along the river','川沿いの古本屋が箱を開けました','河边的旧书摊打开了箱子'],
    dusk:['치즈 가게 앞에서 모두 한참 고민해요','Everyone takes a long time at the cheese shop','チーズ屋の前でみんな長く迷います','人人都在奶酪店前犹豫好久'],
    night:['정각마다 탑이 반짝여요','The tower sparkles on the hour','毎正時に塔がきらめきます','每到整点，铁塔就会闪烁'] } },
  { id:'barcelona', lat:41.39, lon:2.17, tz:'Europe/Madrid', name:['바르셀로나','Barcelona','バルセロナ','巴塞罗那'], say:{
    dawn:['성당 탑 끝에 크레인이 멈춰 있어요','The cranes are still above the church towers','聖堂の塔の上でクレーンが止まっています','教堂塔尖上的吊车还没开工'],
    day:['발코니마다 식물이 물을 마셔요','Plants are being watered on every balcony','どのバルコニーも水やりの時間です','家家阳台都在给植物浇水'],
    dusk:['저녁은 아직 두 시간 뒤예요','Dinner is still two hours away','夕食はまだ二時間先です','离晚饭还有两个小时'],
    night:['이제야 식당이 붐비기 시작해요','The restaurants are only now filling up','ようやくレストランが混み始めます','餐馆这时才开始热闹'] } },
  { id:'london', lat:51.51, lon:-0.12, tz:'Europe/London', name:['런던','London','ロンドン','伦敦'], say:{
    dawn:['강 위 안개가 다리를 반쯤 가렸어요','River fog hides half of the bridge','川霧が橋を半分隠しています','河上的雾遮住了半座桥'],
    day:['우산을 접었다 폈다 하는 날이에요','It is a day of opening and closing umbrellas','傘を開いたり閉じたりする日です','今天的伞开了又合，合了又开'],
    dusk:['시계탑에 불이 들어왔어요','The clock tower has lit up','時計塔に明かりが灯りました','钟楼亮起了灯'],
    night:['빨간 이층 버스가 거의 비었어요','The red double-decker is almost empty','赤い二階建てバスはほとんど空です','红色双层巴士几乎空了'] } },
  { id:'lisbon', lat:38.72, lon:-9.14, tz:'Europe/Lisbon', name:['리스본','Lisbon','リスボン','里斯本'], say:{
    dawn:['언덕길 전차가 첫 종을 울려요','The hill tram rings its first bell','坂道の路面電車が最初のベルを鳴らします','山坡上的电车敲响了第一声铃'],
    day:['타일 벽이 햇빛을 튕겨 내요','Tiled walls are bouncing back the sun','タイルの壁が日差しをはね返します','瓷砖墙反射着阳光'],
    dusk:['동네 술집 문턱에 작은 잔이 놓였어요','Little glasses are lined up at the corner bar','街角の酒場に小さなグラスが並びました','街角酒馆摆出了一排小酒杯'],
    night:['골목 어딘가에서 노래가 새어 나와요','A song drifts out from somewhere in the lanes','路地のどこかから歌がもれてきます','不知哪条巷子里飘出了歌声'] } },
  { id:'reykjavik', lat:64.15, lon:-21.94, tz:'Atlantic/Reykjavik', name:['레이캬비크','Reykjavik','レイキャビク','雷克雅未克'], say:{
    dawn:['해가 뜨는 데 아주 오래 걸려요','Sunrise takes its time here','日の出にとても時間がかかります','这里的日出要花很长时间'],
    day:['온천 김이 옆으로 누워 날아가요','Steam from the hot springs blows sideways','温泉の湯気が横に流れていきます','温泉的热气被风吹得横着飘'],
    dusk:['빵집 앞에 자전거가 하나 기대 서 있어요','A bicycle is leaning outside the bakery','パン屋の前に自転車が一台立てかけてあります','面包店门口靠着一辆自行车'],
    night:['초록빛이 하늘을 천천히 지나가요','A green light moves slowly across the sky','緑の光が空をゆっくり渡ります','一道绿光缓缓划过天空'] } },
  { id:'rio', lat:-22.91, lon:-43.17, tz:'America/Sao_Paulo', name:['리우데자네이루','Rio de Janeiro','リオデジャネイロ','里约热内卢'], say:{
    dawn:['파도를 타러 나온 사람이 셋 있어요','Three surfers are already out','波に乗る人がもう三人います','已经有三个人出来冲浪了'],
    day:['해변에 파라솔 꽃이 피었어요','Parasols have bloomed on the beach','ビーチにパラソルの花が咲きました','沙滩上开满了遮阳伞'],
    dusk:['바위산에 앉아 박수 치는 사람들이 있어요','People on the rocks are clapping for the sunset','岩の上で夕日に拍手する人がいます','有人坐在岩石上为落日鼓掌'],
    night:['산 위 불빛이 별자리 같아요','The lights on the hills look like constellations','山の明かりが星座のようです','山上的灯火像星座一样'] } },
  { id:'newyork', lat:40.71, lon:-74.01, tz:'America/New_York', name:['뉴욕','New York','ニューヨーク','纽约'], say:{
    dawn:['강 건너 창문이 하나둘 켜져요','Windows are lighting up across the river','川向こうの窓がひとつずつ灯ります','河对岸的窗一扇扇亮起来'],
    day:['노란 택시가 신호 하나에 다 섰어요','All the yellow cabs stopped at one light','黄色いタクシーが同じ信号で止まりました','黄色出租车都停在同一个红灯前'],
    dusk:['길모퉁이 핫도그 수레에 김이 올라요','Steam is rising from the hot dog cart on the corner','角のホットドッグ屋台から湯気が上がります','街角的热狗摊冒着热气'],
    night:['옥상 물탱크 위로 달이 떴어요','The moon is up over the rooftop water tanks','屋上の給水塔の上に月が出ました','月亮升到了屋顶水塔上方'] } },
  { id:'machupicchu', lat:-13.16, lon:-72.55, tz:'America/Lima', name:['마추픽추','Machu Picchu','マチュピチュ','马丘比丘'], say:{
    dawn:['구름이 걷히면서 돌계단이 나타나요','Stone steps appear as the clouds lift','雲が晴れて石段が現れます','云雾散开，石阶渐渐显现'],
    day:['라마가 길 한가운데를 막고 있어요','A llama is blocking the middle of the path','リャマが道の真ん中をふさいでいます','一头羊驼挡在路中央'],
    dusk:['마지막 사람이 내려가고 조용해졌어요','The last visitor has left and it is quiet','最後の人が下りて静かになりました','最后一位游客下山，四周安静了'],
    night:['산이 별을 반쯤 가리고 있어요','The mountains hide half of the stars','山が星を半分隠しています','群山遮住了一半星空'] } },
  { id:'sanfrancisco', lat:37.77, lon:-122.42, tz:'America/Los_Angeles', name:['샌프란시스코','San Francisco','サンフランシスコ','旧金山'], say:{
    dawn:['안개 위로 다리 꼭대기만 보여요','Only the tops of the bridge show above the fog','霧の上に橋のてっぺんだけが見えます','雾气上方只露出桥塔的顶端'],
    day:['언덕 끝에 바다가 걸려 있어요','The sea hangs at the end of the hill','坂の先に海がかかっています','海挂在山坡的尽头'],
    dusk:['안개가 다시 들어오고 있어요','The fog is rolling back in','霧がまた入ってきています','雾又漫进来了'],
    night:['무적 소리가 멀리서 들려요','A foghorn sounds in the distance','遠くで霧笛が鳴っています','远处传来雾笛声'] } },
  { id:'honolulu', lat:21.31, lon:-157.86, tz:'Pacific/Honolulu', name:['호놀룰루','Honolulu','ホノルル','火奴鲁鲁'], say:{
    dawn:['바다가 아직 회색이고 바람이 따뜻해요','The sea is still grey and the wind is warm','海はまだ灰色で、風が暖かいです','海还是灰色的，风却很暖'],
    day:['비가 오는데 해도 나 있어요','It is raining and sunny at once','雨なのに日も出ています','一边下雨，一边出太阳'],
    dusk:['서핑 보드를 멘 사람들이 돌아와요','Surfers are walking back with their boards','ボードを抱えた人たちが帰ってきます','扛着冲浪板的人们回来了'],
    night:['야자나무 잎이 비 오는 소리를 내요','The palm leaves sound like rain','ヤシの葉が雨のような音を立てます','棕榈叶沙沙响，像在下雨'] } },
  { id:'sydney', lat:-33.87, lon:151.21, tz:'Australia/Sydney', name:['시드니','Sydney','シドニー','悉尼'], say:{
    dawn:['하얀 지붕이 조개처럼 빛나요','The white roofs shine like shells','白い屋根が貝のように光ります','白色屋顶像贝壳一样发亮'],
    day:['점심시간에 수영하러 가는 사람이 있어요','Someone is off for a lunchtime swim','昼休みに泳ぎに行く人がいます','有人趁午休去游泳'],
    dusk:['배들이 다리 밑으로 돌아와요','Boats are coming home under the bridge','船が橋の下を帰ってきます','船只从桥下返航'],
    night:['박쥐가 공원 위를 지나가요','Bats are passing over the park','コウモリが公園の上を飛びます','蝙蝠正飞过公园上空'] } },
  { id:'jeju', lat:33.50, lon:126.53, tz:'Asia/Seoul', name:['제주','Jeju','済州','济州'], say:{
    dawn:['해녀들이 물안경을 쑥잎으로 닦고 있어요','Haenyeo divers are wiping their goggles with mugwort','海女たちがヨモギで水中眼鏡を拭いています','海女们正用艾草擦拭潜水镜'],
    day:['돌담 사이로 바람이 길을 내고 있어요','The wind is finding its way through the stone walls','石垣のすき間を風が通り抜けます','风从石墙的缝隙间穿过'],
    dusk:['오름을 내려온 사람들이 신발의 흙을 털어요','Hikers back from the oreum are shaking off their shoes','オルムを下りた人たちが靴の土を払います','从小火山丘下来的人正抖落鞋上的土'],
    night:['고깃배 불빛이 바다에 한 줄로 켜졌어요','Fishing boats have lit up in a line on the sea','漁船の灯りが海に一列に並びました','渔船的灯在海上亮成一排'] } },
  { id:'busan', lat:35.18, lon:129.08, tz:'Asia/Seoul', name:['부산','Busan','釜山','釜山'], say:{
    dawn:['자갈치 시장 얼음 위에 생선이 놓였어요','Fish are being laid on ice at Jagalchi Market','チャガルチ市場の氷に魚が並びました','札嘎其市场的冰面上摆好了鲜鱼'],
    day:['바닷가 열차가 느리게 지나가요','The beach train is rolling by slowly','海沿いの列車がゆっくり通ります','海边的小火车慢慢驶过'],
    dusk:['다리에 불이 켜지기를 기다리는 사람들이 있어요','People are waiting for the bridge to light up','橋のライトアップを待つ人がいます','有人在等大桥亮灯'],
    night:['파도 소리와 버스킹 노래가 섞여요','Waves are mixing with a busker’s song','波の音と路上ライブの歌が混ざります','海浪声和街头歌声混在一起'] } },
  { id:'gyeongju', lat:35.86, lon:129.22, tz:'Asia/Seoul', name:['경주','Gyeongju','慶州','庆州'], say:{
    dawn:['왕릉 사이로 안개가 낮게 깔렸어요','Low mist lies between the royal tombs','王陵の間に霧が低く流れます','王陵之间飘着薄雾'],
    day:['능 옆 잔디에서 도시락을 먹어요','People are having lunch boxes on the grass by the tombs','古墳のそばの芝生でお弁当を食べています','人们在古坟旁的草地上吃便当'],
    dusk:['첨성대 앞에 삼각대가 하나씩 늘어요','Tripods are gathering in front of Cheomseongdae','瞻星台の前に三脚が増えていきます','瞻星台前的三脚架越来越多'],
    night:['연못에 궁궐이 거꾸로 떠 있어요','The palace is floating upside down in the pond','池に宮殿が逆さに浮かんでいます','宫殿倒映在池塘里'] } },
  { id:'osaka', lat:34.69, lon:135.50, tz:'Asia/Tokyo', name:['오사카','Osaka','大阪','大阪'], say:{
    dawn:['시장 다시마 가게가 문을 열어요','A kelp shop in the market is opening up','市場の昆布屋が店を開けます','市场里的昆布店开门了'],
    day:['다코야키가 철판 위에서 구르고 있어요','Takoyaki are rolling on the hot plate','鉄板の上でたこ焼きが転がっています','章鱼烧正在铁板上翻滚'],
    dusk:['도톤보리 간판이 하나씩 켜져요','Dotonbori’s signs are coming on one by one','道頓堀の看板がひとつずつ灯ります','道顿堀的招牌一块块亮起来'],
    night:['강물이 간판 색으로 물들었어요','The canal has taken on the colours of the signs','川が看板の色に染まりました','河水染上了招牌的颜色'] } },
  { id:'sapporo', lat:43.06, lon:141.35, tz:'Asia/Tokyo', name:['삿포로','Sapporo','札幌','札幌'], say:{
    dawn:['밤새 온 눈에 첫 발자국이 났어요','The first footprints are in last night’s snow','夜の雪に最初の足跡がつきました','昨夜的雪上留下了第一串脚印'],
    day:['시계탑 앞에서 모두 고개를 들어요','Everyone looks up in front of the clock tower','時計台の前でみんな見上げています','大家都在钟楼前抬起了头'],
    dusk:['노면전차 창에 김이 서렸어요','The tram windows have fogged up','市電の窓が曇りました','有轨电车的车窗蒙上了雾气'],
    night:['미소 라멘에 버터가 천천히 녹아요','Butter is slowly melting into miso ramen','味噌ラーメンでバターがゆっくり溶けます','黄油在味噌拉面里慢慢融化'] } },
  { id:'taipei', lat:25.03, lon:121.56, tz:'Asia/Taipei', name:['타이베이','Taipei','台北','台北'], say:{
    dawn:['두유 가게에 벌써 줄이 섰어요','There’s already a line at the soy milk shop','豆乳の店にもう列ができています','豆浆店前已经排起了队'],
    day:['찻집 주전자에서 우롱 향이 나요','Oolong is steeping at the teahouse','茶館の急須から烏龍の香りがします','茶馆的壶里飘出乌龙茶香'],
    dusk:['골목마다 스쿠터가 물결처럼 지나가요','Scooters are streaming through the lanes','スクーターが波のように通ります','机车像浪潮一样穿过街巷'],
    night:['야시장 지파이가 얼굴보다 커요','The fried chicken at the night market is bigger than your face','夜市の唐揚げは顔より大きいです','夜市的鸡排比脸还大'] } },
  { id:'shanghai', lat:31.23, lon:121.47, tz:'Asia/Shanghai', name:['상하이','Shanghai','上海','上海'], say:{
    dawn:['와이탄에서 느린 체조가 시작됐어요','Slow morning exercises have begun on the Bund','外灘でゆっくりした体操が始まりました','外滩上有人打起了太极'],
    day:['플라타너스 그늘로 자전거가 지나가요','A bicycle glides under the plane trees','プラタナスの木陰を自転車が通ります','自行车从梧桐树荫下骑过'],
    dusk:['강 건너 탑에 불이 층층이 켜져요','Lights are climbing the towers across the river','川向こうの塔に灯りが段々と入ります','对岸的高楼一层层亮起灯'],
    night:['유람선이 불빛 사이를 지나가요','A river cruise is slipping through the lights','遊覧船が灯りの間を進みます','游船穿行在灯影之间'] } },
  { id:'hoian', lat:15.88, lon:108.33, tz:'Asia/Ho_Chi_Minh', name:['호이안','Hoi An','ホイアン','会安'], say:{
    dawn:['강가 시장에 채소 배가 닿았어요','Vegetable boats have reached the riverside market','川辺の市場に野菜の舟が着きました','运菜的小船靠上了河边市场'],
    day:['재단사가 줄자를 목에 걸고 웃어요','A tailor smiles with a tape measure around her neck','仕立屋さんが首に巻き尺をかけて笑います','裁缝脖子上挂着软尺，笑着招呼'],
    dusk:['노란 벽 앞에 등불이 하나씩 달려요','Lanterns are being hung along the yellow walls','黄色い壁に灯籠がひとつずつ掛かります','黄墙前挂起了一盏盏灯笼'],
    night:['종이 등이 강을 따라 떠내려가요','Paper lanterns are drifting down the river','紙の灯籠が川を流れていきます','纸灯顺着河水漂去'] } },
  { id:'bali', lat:-8.65, lon:115.22, tz:'Asia/Makassar', name:['발리','Bali','バリ','巴厘岛'], say:{
    dawn:['집 앞에 꽃 바구니가 놓였어요','Little flower offerings are set out by the doors','家の前に花のお供えが置かれました','家门口摆上了小小的花供'],
    day:['논 사이로 오리 떼가 줄지어 가요','Ducks are marching through the rice terraces','田んぼをアヒルが列になって歩きます','一队鸭子穿过梯田'],
    dusk:['해변에서 옥수수 굽는 연기가 올라요','Smoke is rising from corn grills on the beach','浜辺で焼きとうもろこしの煙が上がります','沙滩上升起烤玉米的烟'],
    night:['도마뱀이 처마에서 제 이름을 불러요','A gecko is calling its own name from the eaves','トッケイヤモリが軒先で自分の名を呼びます','大壁虎在屋檐下叫着自己的名字'] } },
  { id:'siemreap', lat:13.36, lon:103.86, tz:'Asia/Phnom_Penh', name:['시엠레아프','Siem Reap','シェムリアップ','暹粒'], say:{
    dawn:['연못가에 모두 조용히 앉아 기다려요','Everyone sits quietly waiting by the pond','池のほとりでみんな静かに待っています','大家静静地坐在池边等待'],
    day:['나무뿌리가 돌문을 꼭 안고 있어요','Tree roots are hugging a stone doorway','木の根が石の門を抱きしめています','树根紧紧抱住了石门'],
    dusk:['툭툭이 붉은 흙길을 돌아와요','A tuk-tuk is coming home down the red dirt road','トゥクトゥクが赤い土の道を帰ってきます','突突车沿着红土路返回'],
    night:['야시장에서 스카프를 색깔별로 접어요','Scarves are being folded by colour at the night market','ナイトマーケットでスカーフを色ごとにたたみます','夜市里，围巾按颜色叠好'] } },
  { id:'kualalumpur', lat:3.14, lon:101.69, tz:'Asia/Kuala_Lumpur', name:['쿠알라룸푸르','Kuala Lumpur','クアラルンプール','吉隆坡'], say:{
    dawn:['로티 반죽이 공중에서 한 바퀴 돌아요','Roti dough is spinning in the air','ロティの生地が空中で一回転します','飞饼面团在空中转了一圈'],
    day:['갑자기 비가 와서 모두 처마 밑에 섰어요','A sudden shower has everyone under the awnings','急な雨でみんな軒下に入りました','突然下雨，大家都躲到屋檐下'],
    dusk:['쌍둥이 탑 아래 분수가 춤을 춰요','Fountains are dancing below the twin towers','ツインタワーの下で噴水が踊ります','双子塔下的喷泉跳起了舞'],
    night:['노점 거리에서 꼬치 연기가 올라요','Skewer smoke is rising along the food street','屋台通りで串焼きの煙が上がります','美食街上升起了烤串的烟'] } },
  { id:'petra', lat:30.33, lon:35.44, tz:'Asia/Amman', name:['페트라','Petra','ペトラ','佩特拉'], say:{
    dawn:['좁은 협곡에 발소리가 먼저 들어와요','Footsteps reach the narrow canyon first','狭い峡谷に足音が先に届きます','脚步声先传进了狭窄的峡谷'],
    day:['바위가 장밋빛에서 주황으로 바뀌었어요','The rock has shifted from rose to orange','岩がばら色からオレンジに変わりました','岩石从玫瑰色变成了橙色'],
    dusk:['낙타들이 무릎을 접고 쉬어요','The camels have folded their knees to rest','ラクダがひざを折って休んでいます','骆驼屈膝歇息'],
    night:['촛불이 협곡을 따라 놓였어요','Candles line the canyon floor','ろうそくが峡谷に沿って並びます','蜡烛沿着峡谷一路摆开'] } },
  { id:'marrakech', lat:31.63, lon:-7.99, tz:'Africa/Casablanca', name:['마라케시','Marrakech','マラケシュ','马拉喀什'], say:{
    dawn:['광장에 오렌지 수레가 하나씩 들어와요','Orange carts are rolling into the square one by one','広場にオレンジの屋台が入ってきます','橙子车一辆辆推进了广场'],
    day:['염색 골목에 실타래가 색색으로 걸렸어요','Skeins of every colour hang in the dyers’ lane','染物の路地に色とりどりの糸が下がります','染匠巷里挂满了五颜六色的线'],
    dusk:['광장 노점에서 연기가 한꺼번에 피어올라요','Smoke rises from all the food stalls at once','広場の屋台から一斉に煙が上がります','广场的小吃摊同时升起了炊烟'],
    night:['북소리를 따라 둥근 구경꾼 무리가 생겼어요','A ring of listeners has formed around the drums','太鼓の音に人の輪ができました','鼓声周围聚起了一圈听众'] } },
  { id:'prague', lat:50.08, lon:14.44, tz:'Europe/Prague', name:['프라하','Prague','プラハ','布拉格'], say:{
    dawn:['다리 위에 화가 한 사람만 나와 있어요','Only one painter is out on the bridge','橋の上には画家が一人だけです','桥上只有一位画家'],
    day:['정각이라 시계탑에서 인형들이 돌아 나와요','It’s the hour, and figures parade on the clock tower','ちょうどの時刻に、時計塔の人形が回ります','整点到了，钟楼上的人偶转了出来'],
    dusk:['트램이 종을 울리며 언덕을 내려와요','A tram rings its bell on the way downhill','トラムがベルを鳴らして坂を下ります','电车敲着铃驶下山坡'],
    night:['가스등이 돌길을 노랗게 비춰요','Gas lamps are lighting the cobbles yellow','ガス灯が石畳を黄色く照らします','煤气灯把石板路照得昏黄'] } },
  { id:'venice', lat:45.44, lon:12.34, tz:'Europe/Rome', name:['베네치아','Venice','ヴェネツィア','威尼斯'], say:{
    dawn:['채소 가게가 배 위에서 문을 열어요','A greengrocer is opening up on a boat','八百屋が船の上で店を開けます','菜贩在船上开张了'],
    day:['골목 끝이 갑자기 물이에요','The lane ends, quite suddenly, in water','路地の先がいきなり水です','巷子尽头突然就是水'],
    dusk:['곤돌라 사공이 모자를 고쳐 써요','A gondolier is straightening his hat','ゴンドラの船頭が帽子をかぶり直します','贡多拉船夫正了正帽子'],
    night:['물소리만 벽을 두드리고 있어요','Only the water is tapping at the walls','水の音だけが壁をたたいています','只有水声轻轻拍打着墙壁'] } },
  { id:'budapest', lat:47.50, lon:19.04, tz:'Europe/Budapest', name:['부다페스트','Budapest','ブダペスト','布达佩斯'], say:{
    dawn:['온천탕에서 김이 하늘로 올라가요','Steam is rising off the thermal baths','温泉の湯気が空へ上がります','温泉的热气升向天空'],
    day:['물속에서 체스를 두는 할아버지들이 있어요','Old men are playing chess in the water','お湯の中でチェスをするおじいさんがいます','老爷爷们泡在水里下棋'],
    dusk:['노란 트램이 강을 따라 지나가요','A yellow tram is running along the river','黄色いトラムが川沿いを走ります','黄色电车沿着河边驶过'],
    night:['국회의사당이 강 위에 금빛으로 떠 있어요','Parliament is floating in gold on the river','国会議事堂が川に金色に浮かびます','国会大厦金灿灿地映在河上'] } },
  { id:'amsterdam', lat:52.37, lon:4.90, tz:'Europe/Amsterdam', name:['암스테르담','Amsterdam','アムステルダム','阿姆斯特丹'], say:{
    dawn:['자전거 벨 소리가 운하를 따라와요','Bicycle bells follow the canals','自転車のベルが運河沿いに響きます','自行车铃声沿着运河响起'],
    day:['집배 지붕에 화분이 나란해요','Flowerpots line the roof of a houseboat','ハウスボートの屋根に鉢が並びます','船屋顶上摆着一排花盆'],
    dusk:['창가마다 커튼 없이 불을 켰어요','Lamps are on in windows without curtains','カーテンのない窓に明かりがつきました','没有窗帘的窗户都亮起了灯'],
    night:['다리 아치마다 작은 전구가 켜졌어요','Tiny bulbs outline every bridge','どの橋にも小さな電球が灯りました','每座桥的拱上都亮起了小灯泡'] } },
  { id:'santorini', lat:36.39, lon:25.46, tz:'Europe/Athens', name:['산토리니','Santorini','サントリーニ','圣托里尼'], say:{
    dawn:['고양이가 하얀 담 위에서 기지개를 켜요','A cat is stretching on a white wall','猫が白い塀の上で伸びをします','猫在白墙上伸懒腰'],
    day:['파란 문 앞에 부겐빌레아가 쏟아져요','Bougainvillea is pouring over a blue door','青い扉にブーゲンビリアがあふれます','三角梅垂满了蓝色的门'],
    dusk:['모두 서쪽 담장에 나란히 앉았어요','Everyone has settled along the west-facing wall','みんな西側の塀に並んで座りました','大家并排坐在西边的矮墙上'],
    night:['절벽 집들이 별처럼 층층이 켜졌어요','The cliff houses have lit up in layers','崖の家々が段々に灯りました','悬崖上的房子一层层亮了起来'] } },
  { id:'edinburgh', lat:55.95, lon:-3.19, tz:'Europe/London', name:['에든버러','Edinburgh','エディンバラ','爱丁堡'], say:{
    dawn:['안개가 성을 절반만 보여 줘요','The mist is showing only half the castle','霧がお城を半分だけ見せています','雾里只露出半座城堡'],
    day:['모퉁이에서 백파이프 소리가 먼저 와요','The bagpipes reach you before the corner does','角を曲がる前にバグパイプが聞こえます','还没转弯，就先听见了风笛声'],
    dusk:['돌계단 골목에 등이 하나 켜졌어요','A single lamp has lit the stone stairway','石段の路地に灯りがひとつつきました','石阶小巷里亮起了一盏灯'],
    night:['펍에서 바이올린과 발 구르는 소리가 나요','A fiddle and stamping feet fill the pub','パブでフィドルと足踏みの音がします','酒吧里传来小提琴声和跺脚声'] } },
  { id:'zermatt', lat:46.02, lon:7.75, tz:'Europe/Zurich', name:['체르마트','Zermatt','ツェルマット','采尔马特'], say:{
    dawn:['봉우리 끝만 먼저 붉어졌어요','Only the tip of the peak has turned pink','峰の先だけが先に赤くなりました','只有峰顶先染上了红色'],
    day:['산악 열차가 톱니를 물고 올라가요','The cog train is climbing, tooth by tooth','登山鉄道が歯車をかんで登ります','齿轮火车一格一格往上爬'],
    dusk:['등산화들이 문 앞에 나란히 놓였어요','Hiking boots are lined up by the door','登山靴がドアの前に並びました','登山靴整齐地摆在门口'],
    night:['산장 창문 하나가 별처럼 떠 있어요','One lit hut window hangs up there like a star','山小屋の窓がひとつ、星のように浮かびます','山屋的一扇窗像星星一样悬在半空'] } },
  { id:'vancouver', lat:49.28, lon:-123.12, tz:'America/Vancouver', name:['밴쿠버','Vancouver','バンクーバー','温哥华'], say:{
    dawn:['수상 비행기가 물을 차고 날아올라요','A seaplane is kicking off the water','水上飛行機が水を蹴って飛び立ちます','水上飞机蹬着水面起飞了'],
    day:['바닷가 길을 도는 자전거가 끝이 없어요','Bikes keep coming around the seawall','海沿いの道を自転車が絶えず回ります','海堤上的自行车络绎不绝'],
    dusk:['까마귀 떼가 한 방향으로 퇴근해요','The crows are commuting home, all one way','カラスの群れが同じ方向へ帰ります','成群的乌鸦朝着同一个方向“下班”'],
    night:['산 위 스키장 불빛이 별보다 밝아요','The ski lights on the mountain outshine the stars','山のスキー場の灯りが星より明るいです','山上滑雪场的灯比星星还亮'] } },
  { id:'mexicocity', lat:19.43, lon:-99.13, tz:'America/Mexico_City', name:['멕시코시티','Mexico City','メキシコシティ','墨西哥城'], say:{
    dawn:['타말레 수레에서 김이 올라와요','Steam is rising from a tamale cart','タマレスの屋台から湯気が上がります','玉米粽小车冒着热气'],
    day:['손풍금 아저씨가 모자를 내밀어요','An organ grinder is holding out his hat','手回しオルガンのおじさんが帽子を差し出します','手摇风琴师伸出了帽子'],
    dusk:['타코 가게에 고기 탑이 돌기 시작했어요','The taco stand’s spit has started to turn','タコス屋で肉の塔が回り始めました','塔可店的烤肉柱开始转动了'],
    night:['군고구마 수레가 긴 휘파람을 불어요','The sweet potato cart gives a long whistle','焼き芋の屋台が長い笛を鳴らします','烤红薯车吹出长长的哨声'] } },
  { id:'buenosaires', lat:-34.60, lon:-58.38, tz:'America/Argentina/Buenos_Aires', name:['부에노스아이레스','Buenos Aires','ブエノスアイレス','布宜诺斯艾利斯'], say:{
    dawn:['밤새 춤춘 사람들이 이제 집에 가요','The all-night dancers are only now going home','一晩中踊った人たちが、いま帰ります','跳了一整夜舞的人们这才回家'],
    day:['산책 아저씨가 개 열 마리와 지나가요','A dog walker goes by with ten dogs','散歩屋さんが犬を十匹連れて通ります','遛狗人牵着十只狗走过'],
    dusk:['길모퉁이에서 탱고 신발을 갈아 신어요','Someone is changing into tango shoes on the corner','街角でタンゴの靴に履き替えます','有人在街角换上探戈舞鞋'],
    night:['밤 열 시, 이제 저녁을 먹기 시작해요','It’s ten o’clock, and dinner is just beginning','夜の十時、ようやく夕食が始まります','晚上十点，晚餐才刚刚开始'] } },
  { id:'queenstown', lat:-45.03, lon:168.66, tz:'Pacific/Auckland', name:['퀸스타운','Queenstown','クイーンズタウン','皇后镇'], say:{
    dawn:['호수가 숨을 쉬듯 천천히 오르내려요','The lake rises and falls as if breathing','湖が息をするようにゆっくり上下します','湖面像呼吸一样缓缓起落'],
    day:['산꼭대기에서 패러글라이더가 뛰어요','Paragliders are stepping off the hilltop','山の上からパラグライダーが飛び出します','滑翔伞从山顶跃下'],
    dusk:['증기선이 뱃고동을 울리며 돌아와요','The steamship is coming home with a long whistle','蒸気船が汽笛を鳴らして帰ってきます','蒸汽船鸣着汽笛归来'],
    night:['은하수가 산 사이에 걸렸어요','The Milky Way hangs between the mountains','天の川が山の間にかかりました','银河挂在群山之间'] } },
];
/* 다른 이름과 도시 48곳에 없는 여행지: [이름들, 도시 id 또는 어울리는 풍경 번호]. 꾸리가 꿈꾸는 그림에 쓴다 */
const PLACE_PICS = [
  [['홋카이도','hokkaido','北海道'],'sapporo'], [['대만','taiwan','台湾'],'taipei'], [['巴厘'],'bali'], [['앙코르와트','앙코르','angkor','アンコール','吴哥'],'siemreap'], [['베니스','ヴェネチア','ベネチア'],'venice'], [['스위스','마터호른','switzerland','スイス','瑞士'],'zermatt'], [['하와이','hawaii','ハワイ','夏威夷'],'honolulu'], [['뉴질랜드','new zealand','ニュージーランド','新西兰'],'queenstown'], [['취리히','zurich','チューリッヒ','苏黎世'],60],
  [['강릉','gangneung','江陵'],53],
  [['여수','yeosu','麗水','丽水'],79],
  [['후쿠오카','fukuoka','福岡','福冈'],77], [['오키나와','okinawa','沖縄','冲绳'],52],
  [['나고야','nagoya','名古屋'],98],
  [['베이징','beijing','北京'],98], [['마카오','macau','macao','マカオ','澳门'],82], [['다낭','da nang','danang','ダナン','岘港'],75],
  [['하노이','hanoi','ハノイ','河内'],59], [['호치민','사이공','ho chi minh','saigon','ホーチミン','胡志明'],77], [['나트랑','nha trang','ニャチャン','芽庄'],85],
  [['푸껫','푸켓','phuket','プーケット','普吉'],30], [['치앙마이','chiang mai','チェンマイ','清迈'],71],
  [['세부','cebu','セブ','宿务'],52], [['보라카이','boracay','ボラカイ','长滩岛'],30], [['괌','guam','グアム','关岛'],85],
  [['코타키나발루','kota kinabalu','コタキナバル','亚庇'],2],
  [['빈','비엔나','vienna','ウィーン','维也纳'],80], [['베를린','berlin','ベルリン','柏林'],81],
  [['피렌체','florence','フィレンツェ','佛罗伦萨'],72],
  [['마드리드','madrid','マドリード','马德里'],42], [['포르투','porto','ポルト','波尔图'],78],
  [['로스앤젤레스','los angeles','ロサンゼルス','洛杉矶'],86], [['라스베이거스','라스베가스','las vegas','ラスベガス','拉斯维加斯'],50],
  [['멜버른','melbourne','メルボルン','墨尔本'],78], [['오클랜드','auckland','オークランド','奥克兰'],54],
];
