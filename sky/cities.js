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
];
/* 도시 24곳에 없는 여행지: [이름들, 어울리는 풍경 번호]. 꾸리가 꿈꾸는 그림에 쓴다 */
const PLACE_PICS = [
  [['제주','jeju','済州','济州'],45], [['부산','busan','釜山'],55], [['강릉','gangneung','江陵'],53],
  [['경주','gyeongju','慶州','庆州'],63], [['여수','yeosu','麗水','丽水'],79], [['오사카','osaka','大阪'],75],
  [['후쿠오카','fukuoka','福岡','福冈'],77], [['삿포로','홋카이도','sapporo','hokkaido','札幌','北海道'],73], [['오키나와','okinawa','沖縄','冲绳'],52],
  [['나고야','nagoya','名古屋'],98], [['타이베이','대만','taipei','taiwan','台北','台湾'],76], [['상하이','shanghai','上海'],64],
  [['베이징','beijing','北京'],98], [['마카오','macau','macao','マカオ','澳门'],82], [['다낭','호이안','da nang','danang','hoi an','ダナン','岘港'],75],
  [['하노이','hanoi','ハノイ','河内'],59], [['호치민','사이공','ho chi minh','saigon','ホーチミン','胡志明'],77], [['나트랑','nha trang','ニャチャン','芽庄'],85],
  [['푸껫','푸켓','phuket','プーケット','普吉'],30], [['치앙마이','chiang mai','チェンマイ','清迈'],71], [['발리','bali','バリ島','巴厘'],86],
  [['세부','cebu','セブ','宿务'],52], [['보라카이','boracay','ボラカイ','长滩岛'],30], [['괌','guam','グアム','关岛'],85],
  [['코타키나발루','kota kinabalu','コタキナバル','亚庇'],2], [['쿠알라룸푸르','kuala lumpur','クアラルンプール','吉隆坡'],3], [['프라하','prague','プラハ','布拉格'],68],
  [['빈','비엔나','vienna','ウィーン','维也纳'],80], [['베를린','berlin','ベルリン','柏林'],81], [['암스테르담','amsterdam','アムステルダム','阿姆斯特丹'],66],
  [['취리히','스위스','zurich','switzerland','チューリッヒ','苏黎世','瑞士'],60], [['부다페스트','budapest','ブダペスト','布达佩斯'],65], [['피렌체','florence','フィレンツェ','佛罗伦萨'],72],
  [['베네치아','베니스','venice','ヴェネツィア','ベネチア','威尼斯'],94], [['마드리드','madrid','マドリード','马德里'],42], [['포르투','porto','ポルト','波尔图'],78],
  [['로스앤젤레스','los angeles','ロサンゼルス','洛杉矶'],86], [['라스베이거스','라스베가스','las vegas','ラスベガス','拉斯维加斯'],50], [['밴쿠버','vancouver','バンクーバー','温哥华'],32],
  [['하와이','hawaii','ハワイ','夏威夷'],30], [['멜버른','melbourne','メルボルン','墨尔本'],78], [['오클랜드','뉴질랜드','auckland','new zealand','オークランド','奥克兰','新西兰'],54],
];
