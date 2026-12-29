/* 29/12 (his remark): «whatever name I give it, with the same meaning, he must understand»: البونج = الإسفنج, بوكس, الحيط = الجدار, الخامية = الستارة…
   Used only when the word of the app itself was not found, and only among the choices of the question on the screen: so «مساند» is an armrest at the armrests, and cushions at the cushions.
   One line = one meaning. A new word is added here */
const VX_W=`اسفنج سفنج سفنجه بونج البونج بونجه فوم سبونج mousse foam
مخده مخدات مخاد مخايد خديه خدادي خداديات وساده وسائد وسايد كوسان كوسانات cushion coussin
مسند مساند ذراع دراع يد يده اليدين كاعده اكودوار accoudoir arm
بوكس بوكسات صندوق صناديق box بكس بوكسه
زاويه زوايا قنت القنت كوان ركن ركنه corner coin
مثلثه مثلث تريانكل triangle مثلته متلته متلت
مربعه مربع كاري مكعب carre square
خشب خشبيه خشبه عود لوح bois wood
تداخل داخله متداخله داخلين متداخلين دخله
مستقيمه مستقيم نيشان مسرح مسرحه سيده سيدا مقاد مقاده طويله droit straight
دائريه دائري مدوره مدور دايره دائره قوس كليه ronde rond
مضلع مضلعه مخمس مسدس مثمن
l ل ال إل
u يو
g جي
صالون صالونات سداري سداريه جلسه جلسات كنب كنبه مجلس salon
ستائر ستاره ستاير خاميه خوامي ريدو ريدوات برادي برده rideau
طاوله طاولات طابله طوابل ميده طبله table
كبيره كبير كبيره كبار grande
صغيره صغير صغار petite
ظهر دوسي ظهريه ضهر الضهر dossier
جدار جدران حيط حيوط حايط حائط ضلع جهه mur wall
ارتفاع علو العلو طلعه hauteur
عمق غرق عرض الجلسه profondeur
عرض وسع largeur
وسط الوسط نص منتصف milieu
مائل مايل عوج معوج penche
مقوس منحني arrondi
مدرج دروج درج مدرجه escalier
ديكور زواق decor
بدون بلا والو sans
سكه ريل رايل مجري سكك rail
عمود عصا تراينكل قصبه ماسوره tringle rod
هوك خطاف خطاطف hook crochet
ويفي ويف موج مواج wave wavy
قطعتان قطعتين جوج زوج اثنين deux
واحده وحده واحد فرد une
يمين اليمين ليمن droite right
يسار اليسار شمال ليسر gauche left
ثوب قماش توب التوب تيسي tissu fabric
كتالوج كاتالوك كطالوك catalogue
نقش زواق نقشه motif
نجوم نجمه نجمات etoile
معينات معين لوزانج لوزه losange
ورود ورده ورد فلور زهور زهره fleur
ساده سامبل سمبل بسيط uni simple اوني يوني
جوزي نوازي جوز نواير noyer walnut
ماهوجني اكاجو acajou
زان hetre beech
ذهبي دهبي ذهب دهب كولد مذهب dore gold
اسود كحل كحله نوار noir black
ابيض بيض بيضه بلان blanc white
احمر حمر حمره روج rouge red
ازرق زرق زرقه بلو bleu blue
اخضر خضر خضره فير vert green
بيج باج بيجي beige
بني قهوي مارون marron brown
رمادي رصاصي كري gris grey
فاتح مفتوح claire light
غامق مغلوق فونسي fonce dark
ثريا الثريا تريا لمبه لوستر نجفه lustre lampe
سجاد السجاد زربيه زرابي سجاده موكيت tapis rug
كامل كامله كلها كلو كلشي tout
نصف نص نفص demi`.split('\n').map(x=>x.split(' '));
/* meanings that belong to one choice of the app and are not in its name */
const VX_A={'مربعه خشبيه':'بوكس مربع خشب','اسفنج زاويه':'اسفنج زاويه كامله','مضلع':'مضلع','صاله g':'صاله','بدون':'والو لا','شكل l':'ركنه زاويه','شكل u':'ركنتين','قطعه ديكور':'زواق'};
const VX_S=new Set('في من ديال د بغيت نديرو ندير دير هاد هادي هاديك واحد كاين شي عافاك شكل نوع ب و او اولا على لي ليا'.split(' ')),VX_M=(()=>{const M=new Map();VX_W.forEach((g,i)=>g.forEach(w=>{const k=lvNorm(w);if(!M.has(k))M.set(k,'§'+i)}));return M})();
const vxC=w=>VX_M.get(w)||VX_M.get(w.replace(/^(وال|بال|لل|ال|ب|ل|و)/,''))||w.replace(/^ال/,''),vxT=t=>[...new Set(lvNorm(t).replace(/[^a-z\u0621-\u064a0-9. ]/g,' ').split(' ').filter(w=>w&&!VX_S.has(w)).map(vxC))];
/* the choice he means: the one whose name is best covered by his words; two as good = none. all: the whole name must be there */
function vxPick(t,L,all){const S=vxT(t);if(!S.length||S.every(w=>w===vxC('زاويه')))return -1;const top=f=>{const R=L.map((x,i)=>{const O=vxT(f(x)),k=O.filter(w=>S.includes(w)).length;return [k?k/O.length+k/100:0,i]}).filter(x=>x[0]>0).sort((a,b)=>b[0]-a[0]);return R.length&&(!R[1]||R[0][0]>R[1][0]+1e-9)&&(!all||R[0][0]>1)?R[0][1]:R.length?-2:-1};const a=top(x=>x);return a===-1&&!all?top(x=>VX_A[lvNorm(x)]||''):a}
