/* 지금 거기는: 도시마다 달라지는 이야기.
   한 줄이 이야기 하나: 때 = 한국어|영어|일본어|중국어
   때: dawn day dusk night(시간대, cities.js 의 한 줄에 더해진다) · spring summer autumn winter(그 도시의 계절) · 그 밖은 날짜.
   날짜: 04-01~04-12 · L8-14~L8-16 음력 · I9-1~I9-30 이슬람력 · E-50~E-46 부활절부터 센 날 · N11-4-4 그 달의 몇째 무슨 요일(0=일) */
const STORIES = {
seoul:`
dawn=빵집 셔터가 반쯤 올라갔어요|A bakery shutter is halfway up|パン屋のシャッターが半分上がりました|面包店的卷帘门拉起了一半
day=고궁 담장을 따라 한복 치마가 지나가요|Hanbok skirts are passing the palace wall|王宮の塀に沿って韓服の裾が通ります|韩服裙摆正沿着宫墙走过
dusk=퇴근길 지하철이 강을 건너고 있어요|The evening subway is crossing the river|帰宅の地下鉄が川を渡っています|下班的地铁正在过江
night=포장마차에서 어묵 국물이 끓고 있어요|Fishcake broth is simmering at a street stall|屋台でおでんのだしが煮えています|路边摊的鱼糕汤正咕嘟作响
spring=골목 담장마다 개나리가 넘어왔어요|Forsythia is spilling over the alley walls|路地の塀からレンギョウがこぼれています|连翘从巷子的墙头探了出来
summer=편의점 앞 파라솔에 빙수가 놓였어요|Shaved ice sits under a shop parasol|コンビニ前のパラソルにかき氷が並びました|便利店门口的遮阳伞下摆着刨冰
autumn=덕수궁 돌담길에 은행잎이 쌓였어요|Ginkgo leaves are piling up along Deoksugung|徳寿宮の石垣道に銀杏の葉が積もりました|德寿宫石墙路上积满了银杏叶
winter=붕어빵 봉지를 품에 안고 걸어요|People walk home hugging bags of fish-shaped buns|たい焼きの袋を抱えて歩いています|人们把鲫鱼饼袋子揣在怀里走
04-01~04-12=여의도 벚꽃길에 돗자리가 펼쳐졌어요|Picnic mats are out under the Yeouido cherry trees|汝矣島の桜並木に敷物が広がりました|汝矣岛的樱花路上铺满了野餐垫
L4-1~L4-8=부처님 오신 날을 앞두고 종로에 연등이 걸렸어요|Lotus lanterns hang over Jongno for Buddha’s birthday|お釈迦様の誕生日を前に鍾路に灯籠が並びました|佛诞将至，钟路挂起了莲灯
L8-14~L8-16=추석이라 온 가족이 송편을 빚어요|It’s Chuseok, and families are shaping rice cakes|秋夕で、家族そろって松餅を作っています|中秋到了，一家人围着做松饼
L1-1~L1-3=설날이라 집집마다 떡국을 끓여요|It’s Lunar New Year, and rice cake soup is on every stove|旧正月で、どの家も雑煮を作っています|春节到了，家家都在煮年糕汤
12-31~01-01=보신각 종소리로 새해를 맞아요|The Bosingak bell is ringing in the new year|普信閣の鐘で新年を迎えます|人们在普信阁的钟声里迎接新年`,
tokyo:`
dawn=개를 데리고 신사 앞을 지나는 사람이 있어요|Someone is walking a dog past a shrine|犬を連れて神社の前を通る人がいます|有人牵着狗走过神社门前
day=건널목이 열리자 모두 함께 걷기 시작해요|The crossing opens and everyone starts at once|踏切が開いて、みんな一斉に歩き出しました|道口一开，大家一起迈开了步子
dusk=전철이 막 문을 닫고 떠났어요|A train has just closed its doors and left|電車がちょうどドアを閉めて出ました|电车刚刚关上门开走了
night=자판기 하나가 골목을 다 밝히고 있어요|One vending machine is lighting the whole alley|自動販売機がひとつ、路地を照らしています|一台自动售货机照亮了整条小巷
spring=강변 자전거 바구니에 꽃잎이 담겼어요|Petals have landed in bicycle baskets by the river|川辺の自転車のかごに花びらが入りました|河边的自行车筐里落进了花瓣
summer=처마 끝 풍경이 바람을 알려 줘요|A wind chime is telling everyone about the breeze|軒先の風鈴が風を知らせています|屋檐下的风铃在告诉大家起风了
autumn=군고구마 트럭이 느리게 지나가요|A roast sweet potato truck is rolling by slowly|焼き芋の車がゆっくり通ります|卖烤红薯的车慢慢开过
winter=고타쓰 위에 귤이 쌓여 있어요|Mandarins are piled on the kotatsu|こたつの上にみかんが積んであります|被炉上堆着橘子
03-25~04-05=우에노 공원에 꽃놀이 자리를 맡아 뒀어요|Someone is saving a blossom spot in Ueno Park|上野公園で花見の場所取りをしています|有人在上野公园占好了赏花的位置
07-20~07-31=유카타를 입고 불꽃놀이를 보러 가요|People in yukata are off to see the fireworks|浴衣で花火を見に行く人がいます|人们穿着浴衣去看烟花
01-01~01-03=새해 첫 참배를 하려고 줄을 섰어요|A line has formed for the first shrine visit of the year|初詣の列ができています|新年首次参拜，人们排起了队`,
kyoto:`
dawn=두부 가게가 먼저 불을 켰어요|The tofu shop is the first to turn on its light|豆腐屋が最初に明かりをつけました|豆腐店最先亮起了灯
day=찻집 마루에 말차 한 잔이 식고 있어요|A bowl of matcha is cooling on a teahouse porch|茶屋の縁側で抹茶が一杯、冷めていきます|茶屋的木廊上，一碗抹茶正慢慢变凉
dusk=나막신 소리가 골목을 돌아가요|Wooden sandals are clacking around the corner|下駄の音が路地を曲がっていきます|木屐声转过了巷口
night=강가 난간에 둘씩 떨어져 앉아 있어요|Couples sit evenly spaced along the riverbank|川辺に二人ずつ、間をあけて座っています|河边的人两两相隔坐着
spring=철학의 길 물 위로 꽃잎이 떠가요|Petals are floating down the Philosopher’s Path canal|哲学の道の水路を花びらが流れます|哲学之道的水渠上漂着花瓣
summer=강 위에 평상을 놓고 밥을 먹어요|People are dining on platforms over the river|川床で食事をしています|人们在河上的凉台吃饭
autumn=정원 이끼 위에 단풍이 하나 떨어졌어요|A single maple leaf has landed on the garden moss|庭の苔に紅葉が一枚落ちました|庭院的青苔上落了一片枫叶
winter=금빛 누각 지붕에 눈이 얇게 앉았어요|A thin snow has settled on the golden pavilion|金色の楼閣の屋根にうっすら雪が積もりました|金色楼阁的屋顶落了一层薄雪
07-01~07-31=기온 축제 달이라 골목에서 피리 소리가 나요|It’s Gion Festival month, and flutes echo in the lanes|祇園祭の月、路地から笛の音がします|祇园祭的月份，巷子里传来笛声
08-16=산비탈에 글자 모양 불을 켜는 날이에요|Tonight giant characters burn on the hillsides|山に文字の送り火が灯る日です|今天山坡上会点起字形的火
11-15~12-05=절 마당 단풍이 가장 붉은 때예요|The temple maples are at their reddest|お寺の紅葉が一番赤い頃です|正是寺院枫叶最红的时候`,
hongkong:`
dawn=공원에서 느린 체조를 하는 사람들이 있어요|People are moving slowly through tai chi in the park|公園で太極拳をする人たちがいます|公园里有人在打太极
day=딤섬 수레가 식탁 사이를 지나가요|A dim sum cart is weaving between the tables|点心のワゴンがテーブルの間を通ります|点心车在餐桌间穿行
dusk=언덕 전차를 타려고 줄을 섰어요|A line is waiting for the Peak Tram|ピークトラムを待つ列ができました|人们排队等着坐山顶缆车
night=간판 불빛이 비에 젖은 길에 번져요|Shop signs are glowing on the wet street|看板の明かりが濡れた道ににじみます|招牌的灯光晕开在湿漉漉的路上
spring=안개가 고층 건물의 반을 숨겼어요|Fog has hidden half of every tower|霧が高層ビルの半分を隠しました|雾遮住了高楼的一半
summer=얼린 레몬차 잔에 물방울이 맺혔어요|An iced lemon tea is beading with water|アイスレモンティーのグラスに水滴がつきました|冻柠茶的杯壁挂满了水珠
autumn=바람이 선선해서 모두 천천히 걸어요|The breeze is cool, so everyone is walking slower|風が涼しくて、みんなゆっくり歩きます|秋风凉爽，大家都放慢了脚步
winter=뚝배기 밥이 익는 냄새가 나요|Clay pot rice is cooking somewhere|土鍋ご飯の炊ける匂いがします|空气里飘着煲仔饭的香味
L1-1~L1-3=음력설이라 빨간 봉투가 오가요|It’s Lunar New Year, and red envelopes are changing hands|旧正月で、赤い封筒が行き交います|农历新年，大家互派利是
L5-5=용선 북소리가 바다에 울려요|Dragon boat drums are echoing over the water|龍舟の太鼓が海に響きます|龙舟的鼓声回荡在海面
L8-14~L8-16=중추절 등불이 공원에 가득해요|Mid-Autumn lanterns fill the park|中秋節の灯籠が公園にいっぱいです|中秋花灯挂满了公园`,
singapore:`
dawn=카야 토스트 굽는 냄새가 나요|Kaya toast is on the grill|カヤトーストを焼く匂いがします|飘来了烤咖椰吐司的香味
day=온실 안 폭포 옆에서 더위를 식혀요|People are cooling off by the indoor waterfall|温室の滝のそばで涼んでいます|人们在室内瀑布旁乘凉
dusk=사테 굽는 연기가 길 하나를 채웠어요|Satay smoke has filled a whole street|サテを焼く煙が通りいっぱいです|烤沙爹的烟弥漫了整条街
night=강가 창고 거리에 웃음소리가 남아 있어요|Laughter lingers along the old riverside warehouses|川沿いの倉庫街に笑い声が残っています|河畔的老仓库街还留着笑声
spring=난초 정원에 새 꽃대가 올라왔어요|New stems are rising in the orchid garden|蘭の庭に新しい花芽が上がりました|兰花园里抽出了新的花茎
summer=두리안 가게 앞이 붐비는 철이에요|It’s the season when durian stalls get crowded|ドリアンの店がにぎわう季節です|到了榴莲摊热闹的季节
autumn=수달 가족이 강둑을 건너가요|A family of otters is crossing the riverbank|カワウソの家族が川岸を渡ります|水獭一家正穿过河岸
winter=우산 아래로 비가 하루 종일 와요|It’s the rainy season, and umbrellas stay open all day|一日じゅう傘が手放せない雨の季節です|雨季里，整天都撑着伞
08-09=나라 생일이라 오늘 밤 만 위로 불꽃이 올라요|It’s National Day, with fireworks over the bay tonight|建国記念日、今夜は湾に花火が上がります|国庆日，今晚滨海湾会放烟花
L1-1~L1-7=음력설이라 거리마다 등이 걸렸어요|Lanterns hang over the streets for Lunar New Year|旧正月で通りに灯籠が並びます|农历新年，街上挂满了灯笼`,
bangkok:`
dawn=스님들이 맨발로 골목을 걸어요|Monks are walking the lanes barefoot|お坊さんが裸足で路地を歩きます|僧人赤脚走过小巷
day=툭툭 기사가 그늘에서 낮잠을 자요|A tuk-tuk driver is napping in the shade|トゥクトゥクの運転手が日陰で昼寝中です|突突车司机在树荫下打盹
dusk=팟타이 냄비에서 불꽃이 올라요|Flames are leaping from a pad thai wok|パッタイの鍋から炎が上がります|炒河粉的锅里蹿起了火苗
night=수상 버스 마지막 배가 손님을 기다려요|The last river boat is waiting for passengers|最後の水上バスがお客を待っています|末班水上巴士在等客人
spring=망고 찹쌀밥이 가장 맛있는 때예요|It’s the best time of year for mango sticky rice|マンゴーともち米が一番おいしい頃です|正是芒果糯米饭最好吃的时候
summer=소나기 소리에 시장 천막이 북처럼 울려요|Rain is drumming on the market awnings|スコールで市場のテントが太鼓のように鳴ります|骤雨敲得市场的棚子咚咚响
autumn=강물이 계단 두 칸까지 올라왔어요|The river has climbed two steps up the pier|川の水が階段二段まで上がりました|河水漫上了两级台阶
winter=바람이 선선해서 모두 밖에서 밥을 먹어요|It’s cool out, so everyone is eating outside|風が涼しく、みんな外で食べています|天气凉爽，大家都在外面吃饭
04-13~04-15=송끄란이라 온 거리가 물놀이 중이에요|It’s Songkran, and every street is a water fight|ソンクランで街じゅう水かけ遊びです|泼水节，满街都在泼水
L10-14~L10-16=강에 촛불을 띄운 꽃배가 흘러가요|Candlelit flower boats are drifting down the river|ろうそくを乗せた花の舟が川を流れます|点着蜡烛的水灯顺河漂流`,
agra:`
dawn=차이 끓이는 냄비에서 김이 올라요|Steam is rising from a pot of chai|チャイの鍋から湯気が上がります|煮茶的锅里冒着热气
day=공작새가 정원 담 위에 앉아 있어요|A peacock is sitting on the garden wall|クジャクが庭の塀にとまっています|一只孔雀停在花园墙头
dusk=지붕마다 연을 날리는 아이들이 있어요|Children are flying kites from the rooftops|屋上ごとに凧を揚げる子がいます|屋顶上有孩子在放风筝
night=시장 골목에 단 과자 냄새가 남았어요|The bazaar still smells of sweets|市場の路地に甘いお菓子の匂いが残っています|集市的小巷里还留着甜点的香味
spring=강가 밭에 노란 겨자꽃이 폈어요|Yellow mustard is in bloom by the river|川辺の畑に黄色いからし菜が咲きました|河边田里开了黄色的芥菜花
summer=첫 장맛비에 흙냄새가 올라와요|The first monsoon rain smells of earth|最初の雨で土の匂いが立ちます|第一场季风雨带来泥土的气息
autumn=연못에 비친 돔이 또렷해요|The dome is sharp in the reflecting pool|池に映るドームがくっきりしています|水池里的穹顶倒影格外清晰
winter=안개가 돔을 통째로 감춰 버렸어요|Fog has hidden the whole dome|霧がドームをまるごと隠しました|大雾把整个穹顶都藏了起来
02-18~02-27=타지 축제라 공예 장터가 열렸어요|The Taj festival craft fair is open|タージの祭りで工芸市が開いています|泰姬节的手工艺市集开张了`,
dubai:`
dawn=나무배 돛대 위에 갈매기가 앉아 있어요|A gull is resting on the mast of a wooden dhow|木の船の帆柱にカモメがとまっています|海鸥停在木船的桅杆上
day=향신료 시장에서 사프란 값을 흥정해요|Someone is haggling over saffron at the spice souk|香辛料市場でサフランの値段を交渉中です|香料市场里有人在为藏红花讲价
dusk=작은 나무배가 물길을 이리저리 건너다녀요|Small wooden abras are zigzagging across the creek|小さな木の舟が運河を行き来しています|小木船在河道上来来往往
night=분수가 음악에 맞춰 허리를 숙여요|The fountain is bowing in time to music|噴水が音楽に合わせておじぎします|喷泉随着音乐弯下腰
spring=사막에 며칠만 피는 풀꽃이 나왔어요|Desert wildflowers are out for just a few days|砂漠に数日だけの花が咲きました|沙漠里开出了只有几天的野花
summer=모두 시원한 실내로 피신했어요|Everyone has escaped indoors to the cool|みんな涼しい室内に避難しました|大家都躲进了凉快的室内
autumn=대추야자가 상자마다 가득해요|The boxes are full of fresh dates|箱いっぱいにデーツが並びました|椰枣装满了一箱又一箱
winter=사막에서 모닥불을 피우기 좋은 날이에요|It’s good weather for a campfire in the desert|砂漠で焚き火をするのにいい日です|正是在沙漠里生篝火的好天气
I9-1~I9-29=라마단이라 저녁마다 온 동네가 함께 먹어요|It’s Ramadan, and the whole street eats together each evening|ラマダンで、毎晩ご近所みんなで食べます|斋月里，每晚整条街的人一起吃饭
12-02~12-03=건국 기념일이라 거리마다 깃발이 걸렸어요|Flags line the streets for National Day|建国記念日で通りに旗が並びます|国庆日，街上挂满了旗帜
12-31=오늘 밤 가장 높은 탑이 불꽃으로 빛나요|Tonight the tallest tower lights up with fireworks|今夜、一番高い塔が花火で輝きます|今晚最高的塔会被烟花点亮`,
istanbul:`
dawn=깨빵 장수가 쟁반을 머리에 이고 나왔어요|A simit seller is out with a tray on his head|ゴマパン売りが盆を頭にのせて出てきました|卖芝麻圈的人顶着托盘出门了
day=시장 천장 아래 등잔이 수백 개 매달렸어요|Hundreds of lamps hang under the bazaar roof|市場の天井にランプが何百も下がっています|集市的顶棚下挂着几百盏灯
dusk=퇴근 배에서 홍차 잔이 달그락거려요|Tea glasses are clinking on the ferry home|帰りの船で紅茶のグラスが鳴ります|下班的渡轮上，茶杯叮当作响
night=탁블라 판 위로 주사위가 굴러요|Dice are rolling across a backgammon board|バックギャモンの盤にさいころが転がります|骰子在双陆棋盘上滚动
spring=해협 언덕에 보랏빛 나무꽃이 폈어요|Judas trees are purple on the Bosphorus hills|海峡の丘に紫の花の木が咲きました|海峡边的山坡开满了紫荆花
summer=길에서 옥수수를 구워 팔아요|Corn is roasting on street carts|道ばたで焼きとうもろこしを売っています|街边在卖烤玉米
autumn=석류를 눌러 짠 주스가 새빨개요|The pomegranate juice is bright red|搾りたてのザクロジュースが真っ赤です|现榨的石榴汁红艳艳的
winter=따뜻한 살렙에 계핏가루를 뿌려요|Cinnamon is going on a cup of hot salep|温かいサーレップにシナモンをふります|热乎乎的兰茎奶上撒了肉桂粉
04-05~04-30=튤립 축제라 공원이 색색이에요|It’s tulip season, and the parks are full of colour|チューリップ祭りで公園が色とりどりです|郁金香节，公园里五彩缤纷
I9-1~I9-29=라마단이라 첨탑 사이에 빛으로 쓴 글이 걸렸어요|For Ramadan, words in lights hang between the minarets|ラマダンで、尖塔の間に光の文字が架かります|斋月里，宣礼塔之间挂起了灯字`,
cairo:`
dawn=빵 판을 머리에 인 자전거가 지나가요|A cyclist passes with a tray of bread on his head|パンの板を頭にのせた自転車が通ります|顶着面包板的自行车驶过
day=나일강 돛배가 바람을 기다려요|A felucca on the Nile is waiting for wind|ナイルの帆船が風を待っています|尼罗河上的帆船在等风
dusk=사탕수수 즙 가게에 줄이 길어졌어요|The line at the sugarcane juice shop is growing|サトウキビジュースの店に列ができました|甘蔗汁店前排起了长队
night=찻집에서 도미노 놓는 소리가 나요|Dominoes are clicking in a teahouse|茶店でドミノを置く音がします|茶馆里传来推骨牌的声音
spring=모래바람이 하루 불고 하루 쉬어요|The desert wind blows one day and rests the next|砂嵐が一日吹いて一日休みます|风沙刮一天，歇一天
summer=망고 수레가 골목마다 서 있어요|There’s a mango cart in every lane|マンゴーの荷車が路地ごとにいます|每条巷子里都停着芒果车
autumn=대추야자 다발이 나무에서 내려와요|Bunches of dates are coming down from the palms|デーツの房が木から下ろされます|一串串椰枣从树上摘了下来
winter=낙타도 담요를 한 장 덮었어요|Even the camel is wearing a blanket|ラクダも毛布を一枚かけています|连骆驼也披上了毯子
I9-1~I9-29=라마단 등불이 골목마다 걸렸어요|Ramadan lanterns hang in every alley|ラマダンの灯籠が路地ごとに下がっています|斋月的灯笼挂满了每条小巷`,
athens:`
dawn=생선 시장이 먼저 시끌벅적해요|The fish market is the first place to get loud|魚市場が最初ににぎやかになります|鱼市最先热闹起来
day=고양이가 기둥 조각 위에서 자고 있어요|A cat is asleep on a piece of old column|猫が柱のかけらの上で寝ています|一只猫睡在石柱残块上
dusk=길모퉁이 신문 가게가 접이문을 닫고 있어요|The corner kiosk is folding its shutters|街角の売店が扉をたたんでいます|街角的报亭正在收起折叠门
night=식당 주인이 의자를 하나 더 꺼내 와요|The taverna owner is bringing out one more chair|食堂の主人が椅子をもうひとつ出します|小酒馆老板又搬出一把椅子
spring=유적 사이에 양귀비가 빨갛게 폈어요|Red poppies are blooming among the ruins|遺跡の間に赤いポピーが咲きました|遗迹之间开出了红罂粟
summer=섬으로 가는 배가 항구를 꽉 채웠어요|Island ferries have filled the harbour|島へ行く船で港がいっぱいです|开往小岛的船挤满了港口
autumn=올리브를 터는 그물이 펼쳐졌어요|Nets are spread for the olive harvest|オリーブ収穫の網が広げられました|收橄榄的网已经铺开
winter=오렌지 가로수에 열매가 그대로 달렸어요|The street orange trees are still full of fruit|街路樹のオレンジに実がついたままです|行道树上还挂着橙子
06-01~08-20=여름 축제라 저녁마다 옛 돌 극장에 불이 켜져요|The summer festival lights up the ancient theatre each evening|夏の祭りで、毎晩古代劇場に灯りがともります|夏季艺术节，古老的石剧场每晚都会亮灯`,
capetown:`
dawn=펭귄이 뒤뚱뒤뚱 바다로 출근해요|Penguins are waddling off to work in the sea|ペンギンがよちよち海へ出勤します|企鹅摇摇摆摆地下海上班
day=색색의 집 앞에서 빨래가 펄럭여요|Laundry is flapping by the painted houses|色とりどりの家の前で洗濯物が揺れます|彩色房子前晾着飘动的衣服
dusk=산 위로 가는 케이블카가 천천히 돌아요|The cable car is turning slowly as it climbs|山へのロープウェイがゆっくり回ります|上山的缆车缓缓旋转
night=마당마다 고기 굽는 불이 남아 있어요|Braai coals are still warm in the backyards|庭ごとに肉を焼いた火が残っています|院子里烤肉的炭火还没熄
spring=들판에 데이지가 끝없이 폈어요|Daisies are covering the fields|野原いっぱいにデイジーが咲きました|田野里开满了雏菊
summer=남동풍이 불어 모자를 붙잡고 걸어요|The south-easter is up, so hold on to your hat|南東の風で帽子を押さえて歩きます|东南风起，人们按着帽子走
autumn=포도밭에서 새 와인 통을 굴려요|New wine barrels are rolling at the vineyards|ぶどう畑で新しい樽を転がしています|葡萄园里正滚着新酒桶
winter=난로 옆 자리부터 먼저 차요|The seats by the fire are the first to go|暖炉のそばの席から埋まります|壁炉边的座位最先坐满
08-01~10-31=고래가 바닷가 가까이 찾아오는 철이에요|It’s the season when whales come close to shore|クジラが岸の近くまで来る季節です|这个季节鲸鱼会游到岸边
01-02=색색 옷을 입은 악단이 거리를 행진해요|Bands in bright satin are marching through town|色鮮やかな衣装の楽団が行進します|身着彩衣的乐队正在街头游行`,
rome:`
dawn=바리스타가 첫 커피 기계를 데우고 있어요|A barista is warming up the espresso machine|バリスタがコーヒーマシンを温めています|咖啡师正在预热机器
day=분수에 동전이 또 하나 떨어졌어요|Another coin has dropped into the fountain|噴水にコインがまたひとつ落ちました|又一枚硬币落进了喷泉
dusk=광장 식탁에 식전주가 놓였어요|Aperitivo is on the tables in the piazza|広場のテーブルに食前酒が並びました|广场的餐桌上摆好了开胃酒
night=고양이가 유적 안에서 달을 보고 있어요|A cat in the ruins is watching the moon|遺跡の中で猫が月を見ています|一只猫在遗迹里看月亮
spring=스페인 계단이 진달래로 덮였어요|Azaleas are covering the Spanish Steps|スペイン階段がツツジで飾られました|西班牙阶梯摆满了杜鹃花
summer=길가 수도꼭지에서 찬물을 받아요|People are filling bottles at the street fountains|道の水飲み場で冷たい水をくんでいます|人们在街边水龙头接凉水
autumn=군밤 봉지가 손난로를 대신해요|A bag of roast chestnuts doubles as a hand warmer|焼き栗の袋が手を温めてくれます|一袋糖炒栗子正好暖手
winter=가게 창마다 겨울 빵 상자가 쌓였어요|Panettone boxes are stacked in the shop windows|店の窓に冬のパンの箱が積まれました|店铺橱窗里堆满了冬日面包礼盒
04-21=로마의 생일이라 옛 군인 차림이 행진하는 날이에요|It’s Rome’s birthday, and legionaries march today|ローマの誕生日、古代の兵士姿が行進する日です|罗马的生日，今天有古罗马士兵游行
12-08~01-06=나보나 광장에 겨울 장터가 섰어요|The winter market is up in Piazza Navona|ナヴォーナ広場に冬の市が立ちました|纳沃纳广场开起了冬日市集`,
paris:`
dawn=물청소차가 돌길을 씻고 지나가요|A street washer is rinsing the cobblestones|清掃車が石畳を洗っていきます|洒水车冲洗着石板路
day=초록 의자를 끌어다 분수 앞에 앉아요|People are pulling green chairs up to the fountain|緑の椅子を引き寄せて噴水の前に座ります|人们把绿椅子拉到喷泉前坐下
dusk=바게트를 옆구리에 끼고 집에 가요|People are heading home with baguettes under their arms|バゲットを抱えて家へ帰ります|人们夹着长棍面包回家
night=지하철 창으로 불 켜진 부엌이 스쳐 가요|Lit kitchens flash past the metro window|地下鉄の窓に明かりのついた台所が流れます|地铁窗外掠过亮着灯的厨房
spring=카페 의자가 모두 길 쪽을 보고 있어요|Every café chair is facing the street|カフェの椅子がみんな通りを向いています|咖啡馆的椅子全都朝着街道
summer=강가에 모래밭과 파라솔이 생겼어요|There’s a beach with parasols along the river|川辺に砂浜とパラソルができました|河岸变出了沙滩和遮阳伞
autumn=공원 오솔길에 밤송이가 굴러다녀요|Chestnuts are rolling along the park paths|公園の小道に栗が転がっています|公园小路上滚着栗子
winter=뜨거운 초콜릿에 크림을 올려요|Cream is going on top of hot chocolate|ホットチョコレートにクリームをのせます|热巧克力上加了一勺奶油
06-21=음악 축제 날이라 길모퉁이마다 연주가 들려요|It’s the music festival, with a band on every corner|音楽の日で、街角ごとに演奏が聞こえます|音乐节，每个街角都有人演奏
07-14=혁명 기념일이라 오늘 밤 탑 뒤로 불꽃이 올라요|It’s Bastille Day, with fireworks behind the tower tonight|革命記念日、今夜は塔の後ろに花火が上がります|国庆日，今晚铁塔后面会放烟花
12-01~01-02=크리스마스 장터에서 계피 냄새가 나요|The Christmas market smells of cinnamon|クリスマス市からシナモンの香りがします|圣诞市集飘着肉桂香`,
barcelona:`
dawn=시장 상인이 과일을 산처럼 쌓고 있어요|A market seller is stacking fruit into a mountain|市場の人が果物を山のように積んでいます|市场摊主把水果堆成了小山
day=골목 광장에서 공 차는 소리가 울려요|A ball is echoing around a small square|小さな広場でボールを蹴る音が響きます|小广场上回响着踢球声
dusk=버뮤트 잔에 올리브가 하나씩 들어가요|An olive is dropping into each glass of vermouth|ベルモットのグラスにオリーブがひとつずつ|每杯苦艾酒里放进一颗橄榄
night=기타 소리를 따라 골목이 휘어져요|The lane bends toward the sound of a guitar|ギターの音のほうへ路地が曲がります|小巷循着吉他声拐了弯
spring=양파를 숯불에 구워 손으로 먹어요|Spring onions are charred and eaten by hand|ねぎを炭火で焼いて手で食べます|人们用手抓着吃炭烤大葱
summer=바닷가 가게가 샌들 신은 손님뿐이에요|Every customer at the beach bar is in sandals|海辺の店はサンダルのお客ばかりです|海边小店里全是穿凉鞋的客人
autumn=군밤과 군고구마 노점이 나왔어요|Chestnut and sweet potato stalls are out|焼き栗と焼き芋の屋台が出ました|卖烤栗子和烤红薯的小摊出来了
winter=뜨거운 초콜릿에 추로스를 찍어요|Churros are being dipped in hot chocolate|チュロスをホットチョコレートにつけます|人们拿油条蘸热巧克力
04-23=책과 장미를 주고받는 날이에요|Today people give each other books and roses|本とバラを贈り合う日です|今天是互赠书和玫瑰的日子
09-20~09-24=메르세 축제라 사람들이 사람 탑을 쌓아요|It’s La Mercè, and people are building human towers|メルセ祭で人間の塔を作っています|圣梅尔塞节，人们在叠人塔`,
london:`
dawn=우유를 넣은 홍차가 첫 잔으로 나왔어요|The first cup of tea with milk is ready|ミルクティーの一杯目が入りました|第一杯奶茶泡好了
day=공원 다람쥐가 벤치를 하나 차지했어요|A park squirrel has claimed a bench|公園のリスがベンチをひとつ占領しました|公园的松鼠占了一张长椅
dusk=펍 앞 길에 잔을 든 사람들이 서 있어요|People with pints are standing outside the pub|パブの前にグラスを持った人が立っています|酒吧门口站着端酒杯的人
night=극장이 끝나고 우산이 한꺼번에 펴져요|The theatre is out and umbrellas open all at once|劇場が終わり、傘が一斉に開きます|剧院散场，雨伞一齐撑开
spring=공원 잔디가 수선화로 노래졌어요|Daffodils have turned the park yellow|公園の芝生がスイセンで黄色くなりました|公园的草地开满了黄水仙
summer=잔디밭마다 돗자리와 샌드위치가 있어요|There’s a picnic blanket on every lawn|芝生ごとに敷物とサンドイッチがあります|每片草地上都有野餐垫和三明治
autumn=플라타너스 잎이 버스 지붕에 앉았어요|Plane leaves have settled on the bus roofs|プラタナスの葉がバスの屋根に乗りました|梧桐叶落在了公交车顶上
winter=창문마다 김이 서려 거리가 흐릿해요|Every window has steamed up|窓がくもって通りがぼんやり見えます|每扇窗都蒙上了雾气
06-29~07-12=윔블던 철이라 딸기에 크림을 얹어요|It’s Wimbledon, so strawberries come with cream|ウィンブルドンの頃、いちごにクリームをかけます|温网时节，草莓要配奶油
11-05=오늘 밤 여기저기서 모닥불과 불꽃이 올라요|Bonfires and fireworks go up all over town tonight|今夜はあちこちで焚き火と花火が上がります|今晚到处都有篝火和烟花
11-20~01-03=거리마다 크리스마스 불빛이 걸렸어요|Christmas lights are strung across the streets|通りごとにクリスマスの明かりが架かりました|每条街都挂起了圣诞灯`,
lisbon:`
dawn=에그타르트 첫 판이 오븐에서 나왔어요|The first tray of custard tarts is out of the oven|エッグタルトの一枚目が焼き上がりました|第一盘蛋挞出炉了
day=창문 너머로 이웃끼리 수다를 떨어요|Neighbours are chatting from window to window|窓越しにご近所さんがおしゃべりしています|邻居们隔着窗聊天
dusk=노란 전차가 골목을 비집고 올라가요|A yellow tram is squeezing up a narrow street|黄色い路面電車が路地を縫って上ります|黄色电车挤上了窄巷
night=언덕 전망대에 기타 케이스가 열려 있어요|A guitar case lies open at the hilltop lookout|丘の展望台にギターケースが開いています|山顶观景台上，一只吉他盒敞开着
spring=골목 화분에 제라늄이 새로 폈어요|Fresh geraniums are blooming in the lanes|路地の鉢にゼラニウムが咲きました|巷子的花盆里新开了天竺葵
summer=숯불에 정어리 굽는 연기가 올라와요|Sardines are smoking on the grill|炭火でイワシを焼く煙が上がります|炭火上烤着沙丁鱼，烟升了起来
autumn=파도가 커져서 서퍼들이 모여들어요|The waves are growing, and surfers are gathering|波が大きくなりサーファーが集まります|浪大了，冲浪的人聚了过来
winter=비에 젖은 돌바닥이 거울 같아요|The wet cobbles shine like a mirror|雨に濡れた石畳が鏡のようです|被雨打湿的石板路像镜子
06-01~06-30=성인 축제의 달이라 골목마다 색종이가 걸렸어요|It’s the saints’ festival month, with paper garlands in every lane|聖人祭の月、路地に紙飾りが並びます|圣人节的六月，巷子里挂满了彩纸`,
reykjavik:`
dawn=수영장 온탕에 벌써 머리 다섯이 떠 있어요|Five heads are already bobbing in the hot tub|温水プールにもう頭が五つ浮かんでいます|温泉池里已经浮着五个脑袋
day=털이 긴 말들이 바람을 등지고 서 있어요|Long-haired horses are standing with their backs to the wind|毛の長い馬が風に背を向けて立っています|长毛马背对着风站着
dusk=털실 가게에서 스웨터를 짜고 있어요|Someone is knitting a sweater in the wool shop|毛糸屋でセーターを編んでいます|毛线店里有人在织毛衣
night=핫도그 가게만 불을 켜 두었어요|Only the hot dog stand still has its light on|ホットドッグの店だけ明かりがついています|只有热狗摊还亮着灯
spring=퍼핀이 바다에서 절벽으로 돌아와요|Puffins are coming back to the cliffs|ツノメドリが海から崖へ戻ってきます|海鹦从海上飞回了悬崖
summer=들판이 보랏빛 루핀으로 덮였어요|Purple lupins are covering the fields|野原が紫のルピナスでいっぱいです|田野被紫色的鲁冰花覆盖
autumn=산에서 내려온 양들을 주인이 나눠요|Farmers are sorting the sheep down from the hills|山から下りた羊を持ち主が分けています|牧人们在分拣下山的羊群
winter=창가마다 별 모양 등을 켜 두었어요|Star lamps are glowing in the windows|窓辺ごとに星形の灯りがともります|每扇窗前都点着星形的灯
06-10~07-05=한밤에도 책을 읽을 만큼 환해요|It’s bright enough to read at midnight|真夜中でも本が読めるほど明るいです|半夜也亮得能看书
12-12~12-24=장난꾸러기 산타 열셋이 하나씩 내려와요|Thirteen prankster Santas are arriving one by one|いたずら好きのサンタが一人ずつ山を下ります|十三个淘气的圣诞老人一个个下山来`,
rio:`
dawn=빵집에서 치즈빵 냄새가 먼저 나와요|The smell of cheese bread is up before anyone|パン屋からチーズパンの匂いがします|面包店先飘出了奶酪面包的香味
day=모래밭에서 발로만 배구를 해요|They’re playing volleyball with their feet on the sand|砂浜で足だけのバレーをしています|沙滩上有人用脚打排球
dusk=코코넛 장수가 마지막 칼질을 해요|The coconut seller is chopping the last one of the day|ココナツ売りが最後のひとつを割ります|卖椰子的人在劈今天最后一个
night=골목 삼바 모임이 이제 막 시작했어요|A street samba circle is just getting started|路地のサンバの輪が始まったところです|巷子里的桑巴才刚刚开始
spring=숲에서 큰부리새가 한 번 울었어요|A toucan called once from the forest|森でオオハシが一度鳴きました|森林里传来一声巨嘴鸟的叫声
summer=갑자기 비가 와도 아무도 안 뛰어요|It’s raining suddenly, and nobody is running|急に雨が降っても誰も走りません|突然下雨，也没有人跑
autumn=바다가 잔잔해져 파도 소리가 작아요|The sea has calmed and the waves are quiet|海が穏やかになり波の音が小さいです|海面平静下来，浪声变小了
winter=모두 얇은 겉옷을 꺼내 입었어요|The light jackets have come out|みんな薄い上着を出しました|大家都翻出了薄外套
E-51~E-46=카니발이라 온 도시가 북소리에 맞춰 걸어요|It’s Carnival, and the whole city walks to the drums|カーニバルで街じゅうが太鼓に合わせて歩きます|狂欢节，整座城市踩着鼓点走
12-31=모두 흰옷을 입고 해변에 모여요|Everyone is gathering on the beach in white|みんな白い服で浜辺に集まります|大家穿着白衣聚在海边`,
newyork:`
dawn=베이글 가게 앞에 김이 서렸어요|The bagel shop window has fogged up|ベーグル屋の窓がくもりました|贝果店的玻璃蒙上了热气
day=비상계단에 앉아 책을 읽는 사람이 있어요|Someone is reading on a fire escape|非常階段で本を読む人がいます|有人坐在消防梯上看书
dusk=지하철 입구로 사람들이 쏟아져 들어가요|People are pouring down into the subway|地下鉄の入口へ人が流れ込みます|人潮正涌进地铁口
night=재즈 클럽 문이 열릴 때마다 음악이 새요|Music leaks out whenever the jazz club door opens|ジャズクラブの扉が開くたび音楽がもれます|爵士酒吧的门一开，音乐就漏出来
spring=모퉁이 가게 앞에 꽃 양동이가 늘었어요|There are more buckets of flowers outside the corner shops|角の店先に花のバケツが増えました|街角小店门口的花桶多了起来
summer=아이스크림 트럭 노래가 길을 돌아와요|The ice cream truck’s song is coming round again|アイスクリームの車の歌が戻ってきます|冰淇淋车的歌声又绕了回来
autumn=공원 오솔길에서 낙엽 밟는 소리가 나요|Leaves are crunching on the park paths|公園の小道で落ち葉を踏む音がします|公园小路上响着踩落叶的声音
winter=맨홀에서 하얀 김이 올라와요|White steam is rising from the manholes|マンホールから白い湯気が上がります|井盖下冒出白色的蒸汽
07-04=독립 기념일이라 오늘 밤 강 위로 불꽃이 올라요|It’s the Fourth of July, with fireworks over the river tonight|独立記念日、今夜は川に花火が上がります|独立日，今晚河面上会放烟花
N11-4-4=커다란 풍선들이 거리를 행진해요|Giant balloons are parading down the avenue|巨大な風船が通りを行進します|巨大的气球正沿街游行
12-05~01-05=큰 트리 아래에서 스케이트를 타요|People are skating under the big tree|大きなツリーの下でスケートをしています|人们在大圣诞树下滑冰
12-31=모두 새해 공이 내려오기를 기다려요|Everyone is waiting for the ball to drop|みんな新年のボールが降りるのを待っています|大家都在等新年水晶球落下`,
machupicchu:`
dawn=첫 버스가 꼬불길을 올라가고 있어요|The first bus is climbing the hairpin road|始発のバスがつづら折りを上っています|首班车正沿着盘山路往上开
day=돌 틈에서 도마뱀이 얼굴을 내밀어요|A lizard is peeking out between the stones|石のすき間からトカゲが顔を出します|蜥蜴从石缝里探出头来
dusk=아랫마을 역에 마지막 기차가 서 있어요|The last train is waiting in the village below|ふもとの駅に最後の列車が止まっています|山下小镇的车站停着末班火车
night=강물 소리만 골짜기를 채우고 있어요|Only the river is filling the valley with sound|川の音だけが谷を満たしています|只有河水声充满山谷
spring=계단밭 사이로 난초가 하나둘 피어요|Orchids are opening among the terraces|段々畑の間に蘭が咲き始めました|梯田间的兰花一朵朵开了
summer=비구름이 돌담 사이를 걸어 다녀요|Rain clouds are wandering between the walls|雨雲が石垣の間を歩き回ります|雨云在石墙之间走来走去
autumn=비가 그쳐 산이 온통 초록이에요|The rains are over and the mountains are all green|雨がやんで山が一面の緑です|雨季过去，山上一片翠绿
winter=알파카 털모자를 귀까지 내려 써요|Alpaca hats are pulled down over ears|アルパカの帽子を耳までかぶります|人们把羊驼毛帽拉到了耳朵
06-24=가까운 쿠스코에서 태양 축제가 열려요|The sun festival is on in nearby Cusco|近くのクスコで太陽の祭りが開かれます|附近的库斯科正在举行太阳节`,
sanfrancisco:`
dawn=사워도우 빵이 막 구워졌어요|The sourdough has just come out of the oven|サワードウのパンが焼き上がりました|酸面包刚刚出炉
day=바다사자들이 부두를 차지하고 누웠어요|Sea lions have taken over the pier|アシカが桟橋を占領して寝ています|海狮占了码头，躺成一片
dusk=케이블카 종이 언덕 위에서 울려요|A cable car bell is ringing at the top of the hill|ケーブルカーの鐘が坂の上で鳴ります|缆车的铃声在坡顶响起
night=차이나타운 만두 가게에 줄이 남았어요|There’s still a line at the Chinatown dumpling shop|チャイナタウンの餃子屋にまだ列があります|唐人街的饺子店还排着队
spring=언덕 계단에 들꽃이 줄지어 폈어요|Wildflowers line the hillside steps|坂の階段に野の花が並んで咲きました|山坡的台阶旁开了一排野花
summer=한여름인데 모두 겉옷을 입었어요|It’s midsummer, and everyone is in a jacket|真夏なのにみんな上着を着ています|明明是盛夏，大家却都穿着外套
autumn=일 년 중 가장 따뜻한 때가 왔어요|The warmest weeks of the year are here|一年で一番あたたかい頃が来ました|一年中最暖和的时候到了
winter=게 요리 냄비가 부두에 줄지어 있어요|Crab pots are steaming along the wharf|波止場にカニの鍋が並びます|码头上摆着一排排蟹锅
06-24~06-30=무지개 깃발이 거리 끝까지 걸렸어요|Rainbow flags hang all the way down the street|虹の旗が通りの端まで並びます|彩虹旗一直挂到街的尽头`,
honolulu:`
dawn=바다거북이 모래밭에 올라와 쉬어요|A sea turtle is resting on the sand|ウミガメが砂浜で休んでいます|海龟爬上沙滩休息
day=무지개색 빙수가 손목까지 흘러요|Rainbow shave ice is running down to the wrist|虹色のかき氷が手首まで垂れます|彩虹刨冰一直淌到手腕
dusk=우쿨렐레 줄을 맞추는 소리가 들려요|Someone is tuning a ukulele|ウクレレを調弦する音がします|有人在给尤克里里调音
night=횃불 옆에서 느린 훌라를 춰요|A slow hula is on beside the torches|たいまつのそばでゆっくりフラを踊ります|火把旁，有人跳着慢悠悠的草裙舞
spring=골목마다 플루메리아가 떨어져 있어요|Plumeria blossoms are scattered in the lanes|路地にプルメリアの花が落ちています|小路上散落着鸡蛋花
summer=망고나무 밑에 바구니를 놓아 뒀어요|A basket is waiting under the mango tree|マンゴーの木の下にかごを置きました|芒果树下放好了篮子
autumn=바람이 잦아들어 바다가 유리 같아요|The wind has dropped and the sea is like glass|風がやんで海がガラスのようです|风停了，海面像玻璃一样
winter=고래가 새끼를 데리고 찾아오는 철이에요|It’s the season when whales arrive with their calves|クジラが子どもを連れてくる季節です|正是鲸鱼带着幼崽来访的季节
05-01=레이의 날이라 모두 꽃목걸이를 걸었어요|It’s Lei Day, and everyone is wearing flowers|レイの日で、みんな花の首飾りをしています|花环节，人人都戴着花环
12-01~01-01=야자나무에 크리스마스 전구를 감았어요|The palm trees are wrapped in Christmas lights|ヤシの木にクリスマスの電球を巻きました|棕榈树缠上了圣诞彩灯`,
sydney:`
dawn=바다 수영장에 첫 물결이 생겼어요|The first ripples are crossing the ocean pool|海のプールに最初の波紋ができました|海水泳池泛起了第一道水纹
day=흰 앵무새가 난간에서 빵을 노려요|A cockatoo on the railing is eyeing someone’s sandwich|白いオウムが手すりからパンを狙っています|白鹦鹉站在栏杆上盯着面包
dusk=항구 계단에 신발을 벗고 앉았어요|People are sitting barefoot on the harbour steps|港の階段に靴を脱いで座っています|人们脱了鞋坐在港边台阶上
night=마지막 페리가 물 위에 불빛을 끌고 가요|The last ferry is towing its lights across the water|最後のフェリーが灯りを引いて進みます|末班渡轮拖着灯光驶过水面
spring=길이 온통 보랏빛 자카란다예요|The streets are purple with jacaranda|通りが紫のジャカランダでいっぱいです|满街都是紫色的蓝花楹
summer=발에 모래를 묻힌 채 버스를 타요|People are riding the bus with sand on their feet|足に砂をつけたままバスに乗ります|人们脚上沾着沙子就上了公交车
autumn=공원 나무가 드물게 붉어졌어요|A few park trees have quietly turned red|公園の木がちらほら赤くなりました|公园里有几棵树悄悄红了
winter=고래가 북쪽으로 지나가는 철이에요|Whales are passing by on their way north|クジラが北へ通り過ぎる季節です|正是鲸鱼向北迁徙的季节
05-24~06-13=빛 축제라 밤마다 하얀 지붕에 그림이 비쳐요|It’s the light festival, and pictures play on the white sails each night|光の祭りで、夜ごと白い屋根に絵が映ります|灯光节，每晚白色屋顶上都映着图画
12-25=한여름 크리스마스라 해변에서 산타 모자를 써요|It’s a midsummer Christmas, with Santa hats on the beach|真夏のクリスマス、浜辺でサンタ帽をかぶります|盛夏的圣诞节，人们在海滩戴着圣诞帽
12-31=모두 다리 위 불꽃을 기다려요|Everyone is waiting for fireworks on the bridge|みんな橋の花火を待っています|大家都在等大桥上的烟花`,
};
