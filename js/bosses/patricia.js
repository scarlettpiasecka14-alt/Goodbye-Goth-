// Goodbye Goth - Patricia, the Level 1 boss: her art, voice lines, attacks, AI,
// drawing, death cutscene and reward chest.
// V10.67: moved here unchanged from js/levels/level1.js. Values shared with the
// rest of the fight screen are read and written through S (see level1.js).
import { playSfx, playVoiceLine, playMagicZap, playSprayHiss, playThunder, playMusic, playMusicFrom, preloadSfx } from '../audio.js?v=11940';
import { actionHint, unlockControl } from '../controls.js?v=11940';
import { gnow, drawAttackRing, drawPulseRing, SH, OLLY_DRAW_FOOT_OFFSET } from '../engine/shared.js?v=11940';
import { ZOMBIE_INTRO_TOTAL_MS } from './zombie-goth.js?v=11940';
import { clearChainLastGood, drawChainAtlasFrame } from './chain-goth.js?v=11940';

/* V9.1: Chain Goth combat animation packs.
   Each pack is ONE small image holding the chosen frames of an animation (built from the
   animator's 1440x1440 frames by tools/build_chain_assets.py). Every frame row is
   [packX, packY, packW, packH, offsetX, offsetY]; the offsets place the trimmed frame
   relative to her feet. The art faces LEFT, like the Zombie Goth art. */
const CHEST_ATLAS_DATA = {"size":[3958,1448],"frames":[[0,0,262,205,-131,-200],[264,0,262,205,-131,-200],[528,0,262,205,-131,-200],[792,0,262,205,-131,-200],[1056,0,262,205,-131,-200],[1320,0,262,205,-131,-201],[1584,0,262,205,-131,-201],[1848,0,262,206,-131,-201],[2112,0,262,206,-131,-201],[2376,0,262,206,-131,-201],[2640,0,262,206,-131,-201],[2904,0,262,206,-131,-202],[3168,0,262,206,-131,-202],[3432,0,262,206,-131,-202],[3696,0,262,206,-130,-202],[0,208,262,206,-130,-202],[264,208,262,206,-130,-202],[528,208,262,206,-130,-202],[792,208,262,206,-130,-202],[1056,208,262,206,-130,-202],[1320,208,262,206,-130,-202],[1584,208,262,206,-130,-202],[1848,208,262,206,-130,-202],[2112,208,262,206,-129,-202],[2376,208,262,206,-129,-202],[2640,208,262,206,-129,-202],[2904,208,261,206,-129,-202],[3167,208,261,206,-128,-202],[3430,208,261,206,-128,-202],[3693,208,261,206,-128,-202],[0,416,260,206,-127,-202],[262,416,260,206,-127,-202],[524,416,260,206,-127,-202],[786,416,260,206,-126,-202],[1048,416,259,206,-125,-202],[1309,416,258,206,-125,-202],[1569,416,258,206,-125,-202],[1829,416,257,206,-124,-202],[2088,416,257,206,-123,-202],[2347,416,256,206,-122,-202],[2605,416,256,206,-122,-202],[2863,416,255,206,-121,-202],[3120,416,255,206,-121,-202],[3377,416,255,206,-121,-202],[3634,416,255,206,-121,-202],[0,624,255,206,-121,-202],[257,624,255,206,-121,-202],[514,624,255,206,-121,-202],[771,624,255,206,-121,-202],[1028,624,255,206,-121,-202],[1285,624,255,206,-121,-202],[1542,624,255,206,-121,-202],[1799,624,255,206,-121,-202],[2056,624,255,206,-121,-202],[2313,624,255,206,-121,-202],[2570,624,255,206,-121,-202],[2827,624,255,206,-121,-202],[3084,624,255,206,-121,-202],[3341,624,254,206,-121,-202],[3597,624,254,206,-121,-202],[0,832,254,206,-121,-202],[256,832,254,206,-121,-202],[512,832,253,206,-121,-202],[767,832,254,206,-121,-201],[1023,832,255,205,-121,-200],[1280,832,255,204,-121,-200],[1537,832,256,204,-121,-199],[1795,832,256,203,-121,-199],[2053,832,257,203,-121,-198],[2312,832,258,203,-121,-198],[2572,832,258,203,-121,-198],[2832,832,259,203,-121,-198],[3093,832,260,202,-121,-198],[3355,832,260,202,-121,-198],[3617,832,260,202,-121,-198],[0,1040,260,202,-121,-198],[262,1040,260,202,-121,-198],[524,1040,260,202,-121,-198],[786,1040,260,202,-121,-198],[1048,1040,260,202,-121,-198],[1310,1040,260,202,-121,-198],[1572,1040,260,202,-121,-198],[1834,1040,260,202,-121,-198],[2096,1040,260,202,-121,-198],[2358,1040,260,202,-121,-198],[2620,1040,260,202,-121,-198],[2882,1040,260,202,-121,-198],[3144,1040,260,202,-121,-198],[3406,1040,260,202,-121,-198],[3668,1040,260,202,-121,-198],[0,1244,260,202,-121,-198],[262,1244,260,202,-121,-198],[524,1244,260,202,-121,-198],[786,1244,260,202,-121,-198],[1048,1244,260,202,-121,-198],[1310,1244,260,202,-121,-198],[1572,1244,260,202,-121,-198]]};
/* V9.25: Patricia (Level 1 boss) animation packs: one WebP per move, built by tools/build_patricia_assets.py.
   Frame rows are [atlasX, atlasY, w, h, offX, offY] with offsets relative to her feet (source px). Her art faces LEFT
   (except the walk, which faces right and is flipped when drawn). */
const PATRICIA_ATLAS_DATA = {"walk":{"size":[4068,4522],"scale":1.0,"frames":[[0,0,449,636,-223,-632],[451,0,451,635,-224,-632],[904,0,453,634,-225,-632],[1359,0,453,634,-224,-634],[1814,0,452,635,-223,-635],[2268,0,449,635,-219,-636],[2719,0,446,637,-215,-638],[3167,0,442,638,-211,-638],[3611,0,438,642,-206,-640],[0,644,433,642,-201,-640],[435,644,431,644,-199,-640],[868,644,431,644,-199,-640],[1301,644,434,643,-201,-638],[1737,644,438,641,-204,-637],[2177,644,443,639,-208,-635],[2622,644,446,638,-212,-633],[3070,644,452,635,-216,-631],[3524,644,456,635,-221,-631],[0,1290,459,633,-223,-631],[461,1290,461,634,-224,-632],[924,1290,461,635,-224,-633],[1387,1290,457,636,-221,-634],[1846,1290,454,638,-219,-636],[2302,1290,448,639,-213,-638],[2752,1290,443,640,-210,-639],[3197,1290,437,642,-204,-640],[3636,1290,432,644,-201,-641],[0,1936,429,645,-199,-641],[431,1936,428,645,-199,-640],[861,1936,428,644,-201,-639],[1291,1936,429,642,-202,-638],[1722,1936,436,640,-208,-636],[2160,1936,437,638,-212,-633],[2599,1936,443,636,-217,-632],[3044,1936,446,635,-221,-631],[3492,1936,450,634,-224,-631],[0,2583,452,634,-224,-632],[454,2583,451,634,-223,-634],[907,2583,450,635,-221,-635],[1359,2583,447,635,-217,-636],[1808,2583,443,638,-213,-638],[2253,2583,440,640,-208,-639],[2695,2583,434,642,-202,-640],[3131,2583,431,645,-199,-641],[3564,2583,431,645,-197,-640],[0,3230,431,644,-197,-639],[433,3230,433,643,-199,-638],[868,3230,439,641,-204,-636],[1309,3230,443,639,-208,-634],[1754,3230,447,637,-213,-632],[2203,3230,452,635,-217,-631],[2657,3230,456,635,-221,-631],[3115,3230,456,633,-221,-631],[3573,3230,457,634,-221,-632],[0,3876,454,636,-219,-634],[456,3876,453,637,-217,-635],[911,3876,446,638,-212,-637],[1359,3876,441,640,-207,-638],[1802,3876,435,641,-202,-639],[2239,3876,429,644,-197,-640],[2670,3876,426,644,-195,-640]]},"lunge":{"size":[4074,6998],"scale":1.0,"frames":[[0,0,514,569,-254,-566],[516,0,521,569,-255,-566],[1039,0,508,569,-255,-566],[1549,0,481,570,-255,-567],[2032,0,468,570,-255,-567],[2502,0,462,570,-254,-567],[2966,0,440,570,-254,-567],[3408,0,428,570,-254,-567],[0,572,426,569,-255,-566],[428,572,431,569,-254,-566],[861,572,453,569,-254,-566],[1316,572,486,569,-254,-566],[1804,572,503,569,-254,-566],[2309,572,507,569,-254,-566],[2818,572,508,569,-254,-566],[3328,572,507,569,-257,-566],[0,1143,480,572,-254,-569],[482,1143,443,577,-249,-575],[927,1143,412,577,-234,-577],[1341,1143,402,582,-221,-584],[1745,1143,402,580,-210,-588],[2149,1143,410,585,-207,-594],[2561,1143,430,590,-209,-599],[2993,1143,475,595,-251,-604],[3470,1143,604,618,-381,-627],[0,1763,792,599,-579,-608],[794,1763,589,600,-390,-609],[1385,1763,545,599,-371,-608],[1932,1763,497,596,-352,-605],[2431,1763,491,591,-355,-600],[2924,1763,512,583,-289,-592],[3438,1763,543,579,-277,-570],[0,2365,608,538,-246,-532],[610,2365,650,537,-233,-527],[1262,2365,629,568,-205,-544],[1893,2365,639,571,-188,-561],[2534,2365,620,564,-167,-568],[3156,2365,602,609,-175,-613],[0,2976,590,676,-202,-679],[592,2976,590,700,-246,-702],[1184,2976,615,694,-264,-696],[1801,2976,607,689,-263,-690],[2410,2976,670,860,-277,-861],[0,3838,1038,644,-603,-646],[1040,3838,1088,534,-623,-536],[2130,3838,1053,487,-623,-489],[0,4484,1025,488,-619,-491],[1027,4484,984,489,-618,-491],[2013,4484,993,510,-616,-491],[3008,4484,1000,521,-617,-491],[0,5007,1005,516,-617,-490],[1007,5007,1006,512,-618,-490],[2015,5007,1001,509,-619,-490],[3018,5007,1006,500,-619,-490],[0,5525,1036,487,-619,-490],[1038,5525,1059,487,-619,-490],[2099,5525,1073,487,-619,-490],[0,6014,1081,487,-619,-490],[1083,6014,1068,487,-618,-490],[2153,6014,1043,488,-619,-490],[0,6504,1009,492,-619,-490]]},"lightning":{"size":[4050,6031],"scale":0.56,"frames":[[0,0,288,319,-254,-566],[290,0,295,324,-266,-576],[587,0,310,339,-297,-600],[899,0,315,348,-333,-630],[1216,0,337,357,-369,-656],[1555,0,379,364,-432,-675],[1936,0,427,362,-514,-687],[2365,0,462,366,-578,-691],[2829,0,467,379,-589,-684],[3298,0,417,519,-475,-889],[3717,0,333,598,-311,-999],[0,600,345,601,-326,-999],[347,600,414,389,-333,-613],[763,600,389,400,-363,-567],[1154,600,732,627,-685,-999],[1888,600,741,648,-694,-999],[2631,600,773,703,-704,-999],[0,1305,803,761,-754,-999],[805,1305,806,785,-760,-999],[1613,1305,806,806,-760,-999],[2421,1305,806,799,-760,-999],[3229,1305,806,806,-760,-999],[0,2113,806,789,-760,-999],[808,2113,806,786,-760,-996],[1616,2113,806,781,-760,-974],[2424,2113,806,806,-760,-999],[3232,2113,806,806,-760,-999],[0,2921,806,806,-760,-999],[808,2921,806,806,-760,-999],[1616,2921,806,804,-760,-995],[2424,2921,806,802,-760,-991],[3232,2921,806,792,-760,-974],[0,3729,806,796,-760,-980],[808,3729,806,783,-760,-957],[1616,3729,806,774,-760,-942],[2424,3729,806,757,-760,-910],[3232,3729,806,743,-760,-885],[0,4527,806,742,-760,-884],[808,4527,806,755,-760,-907],[1616,4527,806,753,-760,-903],[2424,4527,806,730,-760,-862],[3232,4527,806,715,-760,-835],[0,5284,806,718,-760,-841],[808,5284,806,745,-760,-889],[1616,5284,806,734,-760,-869],[2424,5284,806,733,-760,-868],[3232,5284,806,701,-760,-810]]},"smoke":{"size":[3860,2369],"scale":0.66,"frames":[[0,0,340,376,-254,-566],[342,0,339,376,-254,-566],[683,0,350,374,-271,-568],[1035,0,395,401,-339,-575],[1432,0,407,419,-320,-584],[1841,0,463,432,-352,-590],[2306,0,385,447,-186,-601],[2693,0,556,461,-403,-598],[3251,0,294,428,-287,-580],[3547,0,313,449,-265,-587],[0,463,817,566,-590,-737],[819,463,877,603,-655,-770],[1698,463,688,654,-716,-804],[2388,463,942,677,-754,-826],[0,1142,855,661,-621,-837],[857,1142,326,393,-248,-580],[1185,1142,827,567,-604,-845],[2014,1142,812,593,-576,-859],[2828,1142,809,595,-565,-857],[0,1805,714,562,-542,-827],[716,1805,688,440,-526,-645]]}};
const patAtlas = {};
PATRICIA_ATLAS_DATA.hurtm = {"size":[4096,1627],"scale":1.0,"frames":[[0,0,372,542,-220,-539],[374,0,381,538,-218,-535],[757,0,390,537,-213,-534],[1149,0,406,535,-208,-533],[1557,0,426,534,-206,-531],[1985,0,445,530,-206,-528],[2432,0,454,530,-206,-527],[2888,0,455,530,-204,-528],[3345,0,451,531,-204,-529],[0,544,442,532,-203,-530],[444,544,436,532,-203,-530],[882,544,427,532,-203,-530],[1311,544,419,532,-203,-530],[1732,544,410,532,-203,-530],[2144,544,403,533,-203,-530],[2549,544,394,534,-201,-531],[2945,544,388,534,-201,-532],[3335,544,382,535,-200,-533],[3719,544,377,537,-198,-534],[0,1083,374,539,-198,-537],[376,1083,370,542,-196,-539]]};   // V9.80: her new hurt-reaction clip (medium hit, also used for heavy)
PATRICIA_ATLAS_DATA.hurtm2 = {"size":[4091,3896],"scale":0.8,"frames":[[0,0,331,560,-237,-696],[333,0,333,560,-237,-696],[668,0,339,561,-237,-697],[1009,0,346,562,-237,-698],[1357,0,341,563,-237,-700],[1700,0,325,565,-235,-701],[2027,0,325,563,-233,-700],[2354,0,326,563,-230,-700],[2682,0,326,558,-227,-700],[3010,0,323,557,-223,-698],[3335,0,317,558,-221,-696],[3654,0,310,557,-221,-694],[0,567,306,555,-227,-692],[308,567,309,555,-243,-692],[619,567,307,555,-253,-692],[928,567,309,557,-255,-694],[1239,567,307,558,-255,-696],[1548,567,307,558,-255,-696],[1857,567,323,560,-257,-698],[2182,567,344,560,-261,-698],[2528,567,370,558,-265,-696],[2900,567,378,557,-268,-694],[3280,567,381,553,-269,-688],[3663,567,379,553,-267,-688],[0,1129,373,553,-259,-688],[375,1129,366,554,-251,-690],[743,1129,354,556,-236,-692],[1099,1129,347,558,-225,-694],[1448,1129,336,558,-211,-694],[1786,1129,330,559,-203,-696],[2118,1129,322,559,-195,-696],[2442,1129,320,561,-193,-698],[2764,1129,318,561,-191,-698],[3084,1129,323,560,-195,-698],[3409,1129,336,561,-213,-699],[3747,1129,344,560,-223,-698],[0,1692,346,562,-226,-700],[348,1692,344,562,-227,-700],[694,1692,342,562,-231,-701],[1038,1692,350,563,-233,-702],[1390,1692,366,562,-235,-701],[1758,1692,386,562,-237,-700],[2146,1692,410,556,-245,-693],[2558,1692,418,550,-253,-685],[2978,1692,426,541,-263,-673],[3406,1692,428,537,-267,-668],[0,2257,427,538,-267,-670],[429,2257,424,540,-263,-672],[855,2257,416,542,-253,-674],[1273,2257,411,543,-247,-676],[1686,2257,407,543,-242,-676],[2095,2257,407,544,-242,-677],[2504,2257,407,544,-242,-677],[2913,2257,407,544,-242,-677],[3322,2257,407,544,-242,-677],[0,2803,407,544,-242,-677],[409,2803,406,544,-241,-677],[817,2803,407,544,-242,-677],[1226,2803,407,543,-242,-677],[1635,2803,407,543,-242,-677],[2044,2803,407,543,-242,-677],[2453,2803,407,543,-242,-677],[2862,2803,407,544,-242,-678],[3271,2803,407,544,-242,-678],[3680,2803,407,544,-242,-678],[0,3349,407,544,-242,-678],[409,3349,407,544,-242,-678],[818,3349,407,544,-242,-678],[1227,3349,407,544,-242,-678],[1636,3349,408,544,-243,-678],[2046,3349,408,544,-243,-678],[2456,3349,407,545,-242,-678],[2865,3349,407,545,-242,-678]]};   // V10.60: per Scarlett - a second, new hurt-reaction clip (she staggers back clutching her chest, hand coming up at the end), picked at random alongside the original 'hurtm' so repeated hits don't always look identical
PATRICIA_ATLAS_DATA.jab = {"size":[4007,3392],"scale":1.0,"frames":[[0,0,322,573,-164,-570],[324,0,318,571,-160,-570],[644,0,318,568,-158,-570],[964,0,318,568,-158,-570],[1284,0,329,568,-158,-570],[1615,0,394,568,-158,-570],[2011,0,420,568,-157,-570],[2433,0,440,568,-157,-569],[2875,0,454,568,-157,-569],[3331,0,466,568,-157,-569],[0,575,469,568,-157,-569],[471,575,471,568,-157,-569],[944,575,472,567,-157,-569],[1418,575,473,567,-157,-569],[1893,575,469,567,-157,-569],[2364,575,458,566,-157,-568],[2824,575,437,566,-156,-568],[3263,575,369,566,-155,-568],[3634,575,373,566,-160,-568],[0,1145,383,566,-169,-569],[385,1145,398,566,-183,-569],[785,1145,428,566,-213,-569],[1215,1145,516,566,-301,-569],[1733,1145,595,566,-380,-569],[2330,1145,650,565,-435,-569],[2982,1145,696,561,-482,-565],[0,1713,710,560,-495,-563],[712,1713,716,558,-502,-561],[1430,1713,722,557,-507,-561],[2154,1713,728,556,-512,-560],[2884,1713,731,556,-514,-560],[0,2275,733,556,-515,-560],[735,2275,733,556,-515,-560],[1470,2275,732,556,-515,-560],[2204,2275,731,556,-515,-560],[2937,2275,729,556,-514,-560],[0,2833,727,557,-514,-561],[729,2833,723,557,-514,-561],[1454,2833,720,557,-514,-561]]};   // V9.80: the umbrella jab (pink attack): atlas idx 0-22 = wind-up, 23-38 = thrust (lands at idx 26)
PATRICIA_ATLAS_DATA.stage2 = {"size":[4042,7726],"scale":1.0,"frames":[[0,0,576,716,-288,-714],[578,0,576,716,-288,-714],[1156,0,576,716,-288,-714],[1734,0,576,716,-288,-714],[2312,0,576,716,-288,-714],[2890,0,576,716,-288,-714],[3468,0,574,716,-286,-714],[0,718,570,716,-286,-714],[572,718,568,718,-282,-716],[1142,718,562,718,-278,-716],[1706,718,554,718,-272,-716],[2262,718,552,716,-264,-714],[2816,718,554,714,-260,-712],[3372,718,558,714,-258,-712],[0,1438,572,708,-260,-708],[574,1438,588,704,-262,-704],[1164,1438,604,702,-266,-702],[1770,1438,612,690,-268,-692],[2384,1438,628,682,-272,-684],[3014,1438,648,668,-276,-670],[0,2148,658,654,-278,-658],[660,2148,670,644,-282,-648],[1332,2148,682,628,-284,-632],[2016,2148,702,604,-288,-610],[2720,2148,712,550,-288,-558],[0,2804,716,534,-284,-542],[718,2804,720,534,-286,-542],[1440,2804,712,542,-278,-550],[2154,2804,706,544,-274,-552],[2862,2804,700,544,-270,-552],[0,3350,700,546,-270,-554],[702,3350,698,548,-270,-556],[1402,3350,698,550,-270,-558],[2102,3350,698,550,-270,-558],[2802,3350,698,550,-270,-558],[0,3902,698,550,-270,-558],[700,3902,698,548,-270,-556],[1400,3902,698,542,-270,-550],[2100,3902,700,538,-272,-546],[2802,3902,698,538,-272,-546],[0,4454,698,538,-272,-546],[700,4454,698,538,-272,-546],[1400,4454,698,538,-272,-546],[2100,4454,700,538,-272,-546],[2802,4454,700,538,-272,-546],[0,4994,702,538,-274,-546],[704,4994,702,538,-276,-546],[1408,4994,704,548,-282,-556],[2114,4994,702,564,-288,-572],[2818,4994,698,578,-292,-586],[0,5574,686,606,-296,-614],[688,5574,652,655,-290,-661],[1342,5574,622,680,-282,-682],[1966,5574,600,706,-274,-702],[2568,5574,576,718,-262,-714],[3146,5574,586,720,-278,-716],[0,6296,644,720,-330,-716],[646,6296,708,720,-394,-716],[1356,6296,770,706,-450,-702],[2128,6296,782,704,-456,-700],[2912,6296,782,706,-452,-702],[0,7018,780,706,-450,-702],[782,7018,778,706,-450,-702],[1562,7018,776,706,-450,-702],[2340,7018,776,706,-450,-702]]};   // V10.49: rebuilt again from Scarlett's newest reference clip (65 frames, every 3rd of 193 source) - re-keyed with a 2-stage chroma cleanup (dilated "core" zone) that catches a faint green-screen lighting-falloff band the old single-threshold cleanup missed
PATRICIA_ATLAS_DATA.intro = {"size":[4064,4639],"scale":0.8,"frames":[[0,0,428,512,-209,-636],[430,0,429,512,-209,-636],[861,0,429,512,-209,-636],[1292,0,429,512,-209,-636],[1723,0,429,512,-209,-636],[2154,0,427,512,-209,-636],[2583,0,426,513,-209,-637],[3011,0,424,514,-209,-638],[3437,0,422,514,-208,-638],[0,516,421,514,-208,-638],[423,516,419,514,-207,-638],[844,516,418,514,-207,-638],[1264,516,417,514,-206,-638],[1683,516,417,514,-206,-638],[2102,516,418,514,-206,-638],[2522,516,418,514,-206,-638],[2942,516,419,514,-207,-638],[3363,516,419,514,-207,-638],[0,1032,425,514,-213,-638],[427,1032,432,513,-221,-637],[861,1032,442,513,-233,-637],[1305,1032,449,510,-242,-636],[1756,1032,460,507,-257,-636],[2218,1032,477,504,-279,-636],[2697,1032,510,502,-323,-636],[3209,1032,525,502,-345,-636],[0,1548,530,502,-355,-636],[532,1548,520,502,-347,-636],[1054,1548,482,509,-305,-636],[1538,1548,450,512,-269,-636],[1990,1548,432,513,-251,-637],[2424,1548,419,514,-239,-638],[2845,1548,430,514,-253,-638],[3277,1548,446,513,-273,-637],[0,2064,504,512,-341,-636],[506,2064,518,512,-355,-636],[1026,2064,498,510,-326,-636],[1526,2064,462,507,-277,-636],[1990,2064,446,502,-255,-636],[2438,2064,438,502,-245,-636],[2878,2064,446,503,-257,-635],[3326,2064,479,509,-300,-635],[0,2578,520,511,-355,-635],[522,2578,522,511,-359,-635],[1046,2578,486,511,-317,-635],[1534,2578,450,510,-274,-635],[1986,2578,430,507,-251,-636],[2418,2578,420,504,-239,-636],[2840,2578,433,502,-256,-636],[3275,2578,452,502,-279,-636],[0,3091,492,507,-329,-636],[494,3091,502,511,-342,-637],[998,3091,497,514,-336,-638],[1497,3091,474,514,-309,-638],[1973,3091,430,514,-253,-639],[2405,3091,418,514,-237,-638],[2825,3091,406,514,-217,-638],[3233,3091,409,514,-213,-638],[3644,3091,420,514,-219,-638],[0,3607,426,514,-221,-638],[428,3607,432,514,-223,-638],[862,3607,435,514,-225,-638],[1299,3607,437,514,-228,-638],[1738,3607,437,514,-229,-638],[2177,3607,433,514,-228,-638],[2612,3607,429,514,-226,-638],[3043,3607,422,514,-223,-638],[3467,3607,420,514,-222,-638],[0,4123,418,514,-221,-638],[420,4123,417,514,-222,-638],[839,4123,417,514,-221,-638],[1258,4123,418,514,-222,-638],[1678,4123,419,514,-222,-638]]};   // V10.60: per Scarlett - re-keyed from scratch from her raw Pat321.mp4 clip (replacing the old
// pat-intro.webp, which had a real green/grey chroma-key fringe along her hair and shoulders that
// despill alone never fully cleared - see BUGS.md). New extraction uses a proper linear-unmix key
// against the measured background colour plus an alpha "choke" to kill the soft, ambiguous
// compressed-video edge band that was reading as a pale halo, not just a despill pass over an
// already-bad key. Used for the 3-2-1 countdown phase of her 'intro' state (zombieIntroActive true).
PATRICIA_ATLAS_DATA.dialogue = {"size":[3832,4081],"scale":0.85,"frames":[[0,0,483,582,-287,-680],[485,0,480,581,-285,-679],[967,0,479,579,-283,-677],[1448,0,477,573,-282,-675],[1927,0,473,579,-279,-678],[2402,0,472,580,-279,-679],[2876,0,474,581,-285,-681],[3352,0,480,581,-292,-681],[0,584,482,581,-300,-681],[484,584,482,581,-305,-681],[968,584,484,581,-317,-681],[1454,584,483,581,-321,-680],[1939,584,478,581,-323,-680],[2419,584,473,581,-321,-680],[2894,584,468,581,-315,-680],[3364,584,464,581,-309,-680],[0,1167,463,581,-302,-680],[465,1167,462,581,-297,-680],[929,1167,466,581,-295,-680],[1397,1167,469,581,-295,-680],[1868,1167,473,581,-296,-680],[2343,1167,476,581,-299,-680],[2821,1167,476,581,-301,-680],[3299,1167,477,581,-303,-680],[0,1750,476,581,-305,-680],[478,1750,476,581,-307,-680],[956,1750,474,581,-307,-680],[1432,1750,474,581,-307,-680],[1908,1750,473,581,-305,-680],[2383,1750,473,581,-305,-680],[2858,1750,471,581,-303,-680],[3331,1750,471,580,-303,-679],[0,2333,471,580,-301,-679],[473,2333,471,580,-301,-679],[946,2333,471,580,-301,-679],[1419,2333,471,580,-301,-679],[1892,2333,471,580,-301,-679],[2365,2333,471,580,-301,-679],[2838,2333,472,580,-302,-679],[3312,2333,473,580,-303,-679],[0,2915,473,580,-303,-679],[475,2915,473,580,-303,-679],[950,2915,473,580,-303,-679],[1425,2915,473,580,-303,-679],[1900,2915,473,580,-303,-679],[2375,2915,473,581,-303,-680],[2850,2915,473,581,-303,-680],[3325,2915,473,581,-303,-680],[0,3498,473,581,-303,-680]]};   // V10.60: per Scarlett - "right now the same clip is used for her intro and her 3-2-1 fight, I
// think we should change that." New pack, keyed the same clean way as the 'intro' rebuild above,
// from her new pre-fight dialogue footage (Intro-backpack.mp4) - used only while she's talking
// before the fight (patSpeech, zombieIntroActive false); 'intro' takes back over once the 3-2-1
// countdown itself starts. See drawPatriciaCombat's 'intro' state branch.
// V11.89: Scarlett's three recovery clips (built by tools/build_patricia_recover.py): after lightning, after the sword strike, and rising from the half-health kneel.
PATRICIA_ATLAS_DATA.lrecover = {"size":[2910,1784],"scale":0.7788,"frames":[[0,0,483,444,-346,-570],[485,0,483,444,-346,-570],[970,0,483,444,-346,-570],[1455,0,483,444,-346,-570],[1940,0,483,444,-346,-570],[2425,0,483,444,-346,-570],[0,446,483,444,-346,-570],[485,446,483,444,-346,-570],[970,446,483,444,-346,-570],[1455,446,483,444,-346,-570],[1940,446,483,444,-346,-570],[2425,446,483,444,-346,-570],[0,892,483,444,-346,-570],[485,892,483,444,-346,-570],[970,892,483,444,-346,-570],[1455,892,483,444,-346,-570],[1940,892,483,444,-346,-570],[2425,892,483,444,-346,-570],[0,1338,483,444,-346,-570],[485,1338,483,444,-346,-570],[970,1338,483,444,-346,-570],[1455,1338,483,444,-346,-570],[1940,1338,483,444,-346,-570],[2425,1338,483,444,-346,-570]]};
PATRICIA_ATLAS_DATA.srecover = {"size":[3606,1772],"scale":0.7788,"frames":[[0,0,599,441,-476,-576],[601,0,599,441,-476,-576],[1202,0,599,441,-476,-576],[1803,0,599,441,-476,-576],[2404,0,599,441,-476,-576],[3005,0,599,441,-476,-576],[0,443,599,441,-476,-576],[601,443,599,441,-476,-576],[1202,443,599,441,-476,-576],[1803,443,599,441,-476,-576],[2404,443,599,441,-476,-576],[3005,443,599,441,-476,-576],[0,886,599,441,-476,-576],[601,886,599,441,-476,-576],[1202,886,599,441,-476,-576],[1803,886,599,441,-476,-576],[2404,886,599,441,-476,-576],[3005,886,599,441,-476,-576],[0,1329,599,441,-476,-576],[601,1329,599,441,-476,-576],[1202,1329,599,441,-476,-576],[1803,1329,599,441,-476,-576],[2404,1329,599,441,-476,-576],[3005,1329,599,441,-476,-576]]};
PATRICIA_ATLAS_DATA.srise = {"size":[2544,1772],"scale":0.7788,"frames":[[0,0,422,441,-222,-567],[424,0,422,441,-222,-567],[848,0,422,441,-222,-567],[1272,0,422,441,-222,-567],[1696,0,422,441,-222,-567],[2120,0,422,441,-222,-567],[0,443,422,441,-222,-567],[424,443,422,441,-222,-567],[848,443,422,441,-222,-567],[1272,443,422,441,-222,-567],[1696,443,422,441,-222,-567],[2120,443,422,441,-222,-567],[0,886,422,441,-222,-567],[424,886,422,441,-222,-567],[848,886,422,441,-222,-567],[1272,886,422,441,-222,-567],[1696,886,422,441,-222,-567],[2120,886,422,441,-222,-567],[0,1329,422,441,-222,-567],[424,1329,422,441,-222,-567],[848,1329,422,441,-222,-567],[1272,1329,422,441,-222,-567],[1696,1329,422,441,-222,-567],[2120,1329,422,441,-222,-567]]};
for (const [name, data] of Object.entries(PATRICIA_ATLAS_DATA))
    patAtlas[name] = { img: new Image(), frames: data.frames, scale: data.scale };
// V9.93: per Scarlett, her hair tips show a green fringe across ALL packs (green-screen spill left
// over from keying). Previously only jab+intro were despilled — now every pack gets the pass.
// The loading pipeline already limits concurrency to 3 sheets at a time (see loadPatriciaAssets),
// so the extra despill work is spread across the pipeline, not concentrated in one spike.
// V10.60: 'intro' (re-keyed from scratch) and 'dialogue' (brand new clip, keyed the same clean way)
// are NOT in this list any more - both already come out of their own build pipeline with a proper
// linear-unmix chroma key (see tools/build_patricia_newclips.py), not just a despill pass over an
// already-bad key, so there's no green spill left for this runtime pass to find or fix.
const PAT_ATLAS_VER = { lightning: 10770 };   // V10.77: lightning atlas rebuilt with every frame from the slam on - new number so browsers fetch the new file
const PAT_DESPILL = { jab: true, walk: true, lunge: true, hurtm: true, hurtm2: true, lightning: true, smoke: true, stage2: true, intro: true, dialogue: true, lrecover: true, srecover: true, srise: true };   // V10.61: added hurtm2 (was missing → visible outline), intro & dialogue (re-keyed but still benefit from despill)
// V10.37: per Scarlett, a visible green/translucent outline still showed on some of her frames even
// though despill runs on every pack. Root cause: drawChainAtlasFrame falls back to the RAW,
// un-despilled img whenever the despilled bitmap (pack.bmp) isn't ready yet (`pack.bmp || pack.img`),
// and the only gate before that was "has the raw image finished downloading" - not "has despill
// finished". So the instant a pack's raw file finished loading, before its (synchronous,
// multi-megapixel) despill pass and createImageBitmap had actually completed, any frame from that
// pack drew straight from the still-green raw source. Marking each despilled pack here lets
// drawChainAtlasFrame treat "despill not done yet" the same as "not ready at all" and show the last
// good frame instead of a green one, closing that window.
for (const name of Object.keys(PAT_DESPILL)) if (patAtlas[name]) patAtlas[name].needsDespill = true;
function patDespillCanvas(img, keepBrightEdges = false) {
    const cv = document.createElement('canvas');
    cv.width = img.naturalWidth; cv.height = img.naturalHeight;
    const ctx = cv.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const W = cv.width, H = cv.height;
    const id = ctx.getImageData(0, 0, W, H);
    const d = id.data;
    const n = W * H;
    // V10.58: a faint green-screen fringe can survive the plain per-pixel check below on some packs even
    // after a re-key - a soft, washed-out halo with little colour "excess" to trip the fade below, but
    // still visible once composited over the game's dark background. (The specific "purple line" Scarlett
    // flagged on the sword/vanish-strike swing turned out to be a separate draw-time atlas-bleed issue,
    // fixed in drawChainAtlasFrame instead - checked this pack's own frame data directly and it was
    // already clean, nothing here to catch.) This 2-stage clean is still a worthwhile general safety net
    // for the kind of fringe it DOES catch: find her solid, unambiguous silhouette (>40 alpha), dilate it
    // generously, then zero the alpha of anything OUTSIDE that dilated zone outright, however faint - only
    // fringe can be that far from her actual silhouette, a real part of her never is. (Same idea already
    // hand-applied once, directly to the stage2 asset, in V10.49 - baked in here instead so every
    // PAT_DESPILL-flagged pack gets it automatically.)
    // V10.62: per Scarlett - "the outline is still there... the issue now is just the parts of her
    // hair that are meant to feel wispy or like they have movement" and "check all animations for
    // chroma key issues especially around the floor because several have this issue... mostly in her
    // pointy umbrella spray attack and her walk." Tightened dilation radius from 18 to 12 so wispy
    // hair tips and floor-level fringe get caught by the silhouette-cleanup pass, and lowered the
    // excess threshold so more of the green fringe at the bottom edge gets faded out.
    const DILATE_R = 12;
    const core = new Uint8Array(n);
    for (let i = 0, p = 3; i < n; i++, p += 4) core[i] = d[p] > 40 ? 1 : 0;
    // separable binary dilation: for each row/column, track the nearest "1" seen so far in each
    // direction and mark anything within DILATE_R of one - O(W*H) total, fast even on a 4000x7000 sheet.
    const dilate1D = (src, dst, offset, stride, len) => {
        let nearest = -1e9;
        for (let x = 0; x < len; x++) {
            if (src[offset + x * stride]) nearest = x;
            dst[offset + x * stride] = (x - nearest <= DILATE_R) ? 1 : 0;
        }
        nearest = 1e9;
        for (let x = len - 1; x >= 0; x--) {
            if (src[offset + x * stride]) nearest = x;
            if (nearest - x <= DILATE_R) dst[offset + x * stride] = 1;
        }
    };
    const dil1 = new Uint8Array(n);
    for (let y = 0; y < H; y++) dilate1D(core, dil1, y * W, 1, W);
    const dilated = new Uint8Array(n);
    for (let x = 0; x < W; x++) dilate1D(dil1, dilated, x, W, H);
    const wasGreen = new Uint8Array(n);
    for (let i = 0, p = 0; i < n; i++, p += 4) {
        if (d[p + 3] === 0) continue;   // fully transparent - nothing to despill
        if (!dilated[i]) { d[p + 3] = 0; continue; }   // far enough from her real silhouette to be fringe - gone, whatever its colour
        const r = d[p], g = d[p + 1], b = d[p + 2], a = d[p + 3], mx = Math.max(r, b);
        const excess = g - mx;
        if (excess > 0) {
            if (excess > 3) wasGreen[i] = 1;   // V10.77: remember green-tinted pixels for the edge pass at the end
            d[p + 1] = mx;   // pull the green channel down to whichever of red/blue is stronger
            // V9.99d: fade out edge pixels that were heavily green-screen — these are fringe artifacts
            // the chroma key didn't fully remove (the visible green outline around her sprites).
            // Ramps from no fade at excess=20 to fully transparent at excess=110+.
            // V10.39: was capped at 90% fade, so the worst-contaminated edge pixels always kept a
            // sliver of visible colour - tightened to 100% now that the source atlases themselves
            // have also been reprocessed (outline baked in over every semi-transparent edge, see
            // assets/characters/patricia/atlas/*.webp) so this runtime pass is now just a safety net.
            // V10.62: tightened from excess>20, range 90 to excess>10, range 60 — catches
            // the subtler green fringe around wispy hair and at floor level that the old thresholds missed.
            if (excess > 10) {
                const fade = Math.min(1, (excess - 10) / 60);
                d[p + 3] = Math.max(0, Math.round(a * (1 - fade)));
            }
        }
    }
    // V10.63: per Scarlett - "her outline is completely grey, and she is kneeling on a grey pool."
    // The green-excess pass above catches vivid green fringe, but after chroma-keying some edge pixels
    // lose their colour entirely and become grey/neutral (low saturation) — these are the grey pool at
    // her feet and the grey outline halo. This pass targets semi-transparent, low-saturation pixels that
    // are OUTSIDE the core silhouette (i.e. not fully opaque) — those are almost certainly chroma-key
    // artefacts, not real detail. Fully opaque pixels are kept even if grey (her actual clothing/hair
    // has genuine grey tones). The pass fades these grey fringe pixels proportionally to how far they
    // are from fully opaque and how low their saturation is.
    for (let i = 0, p = 0; i < n; i++, p += 4) {
        const a = d[p + 3];
        if (a === 0 || a === 255) continue;   // skip fully transparent and fully opaque
        const r = d[p], g = d[p + 1], b = d[p + 2];
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        const sat = mx > 0 ? (mx - mn) / mx : 0;
        // V10.64: tightened thresholds — was sat<0.2/a<200, now sat<0.28/a<230 to catch the
        // subtler grey outline Scarlett still sees during half-health and walking.
        // Also added a dark-edge pass: semi-transparent pixels that are very dark (brightness < 40)
        // are almost always chroma-key edge contamination regardless of saturation.
        if (sat < 0.28 && (!core[i] || a < 230)) {
            const greyFade = 1 - sat / 0.28;              // 1.0 at sat=0, 0.0 at sat=0.28
            const alphaFade = Math.min(1, (255 - a) / 80);  // was /120 — now more aggressive
            const fade = Math.min(1, greyFade * alphaFade * 1.8);  // was *1.5
            d[p + 3] = Math.max(0, Math.round(a * (1 - fade)));
        }
        // Dark-edge cleanup: semi-transparent, very dark pixels are outline artefacts
        else if (a < 200 && !core[i] && mx < 40) {
            d[p + 3] = Math.max(0, Math.round(a * 0.3));
        }
    }
    // V10.77: per Scarlett - during the half-health kneel her grey outline was "still very prominent". What's left is a
    // thin LIGHT rim (pale grey-green) right on her edge, mostly round her hair: pixels that were green-screen tinted,
    // so the passes above turned them grey instead of removing them. Here: any pixel within 2px of empty space that was
    // green-tinted and is lighter than her dark hair gets darkened to match it. Metal (sword, umbrella tip) isn't green-
    // tinted, so it's left alone.
    const EDGE_R = 3;
    const clear = new Uint8Array(n);
    for (let i = 0, p = 3; i < n; i++, p += 4) clear[i] = d[p] < 40 ? 1 : 0;
    const nearClear1 = new Uint8Array(n), nearClear = new Uint8Array(n);
    const dilR = (src, dst, offset, stride, len) => {
        let nearest = -1e9;
        for (let x = 0; x < len; x++) { if (src[offset + x * stride]) nearest = x; dst[offset + x * stride] = (x - nearest <= EDGE_R) ? 1 : 0; }
        nearest = 1e9;
        for (let x = len - 1; x >= 0; x--) { if (src[offset + x * stride]) nearest = x; if (nearest - x <= EDGE_R) dst[offset + x * stride] = 1; }
    };
    for (let y = 0; y < H; y++) dilR(clear, nearClear1, y * W, 1, W);
    for (let x = 0; x < W; x++) dilR(nearClear1, nearClear, x, W, H);
    for (let i = 0, p = 0; i < n; i++, p += 4) {
        if (keepBrightEdges || !nearClear[i] || d[p + 3] === 0) continue;   // V11.43: the lightning pack skips this darkening - its thin white bolts are ALL 'edge', so V10.99's pass was turning them black
        const lum = .3 * d[p] + .59 * d[p + 1] + .11 * d[p + 2];
        if (lum <= 45) continue;
        // V10.99: per Scarlett - a grey outline was still left on her hair. Not only green-tinted rim pixels now: any washed-out grey
        // pixel (little colour in it) hugging the edge is darkened too, while coloured ones (red ribbon, gold) are left alone.
        if (!wasGreen[i] && Math.max(d[p], d[p + 1], d[p + 2]) - Math.min(d[p], d[p + 1], d[p + 2]) > 30) continue;
        const k = 45 / lum;   // bring it down to dark-hair brightness, keeping its hue
        d[p] = Math.round(d[p] * k); d[p + 1] = Math.round(d[p + 1] * k); d[p + 2] = Math.round(d[p + 2] * k);
    }
    ctx.putImageData(id, 0, 0);
    return cv;
}
let patAssetsRequested = false;
// V9.95: start downloading the two images the fight needs on frame 1 (intro + jab) as early as
// possible — when the level loads — without decoding them into bitmaps (which is what eats memory).
// The browser caches the downloaded file, so when loadPatriciaAssets() fires later and sets the same
// src, the image is already in the HTTP cache and loads almost instantly. This turns a 3-5 s blank
// screen into a near-instant display on most connections.
let patEssentialsPreloaded = false;
function preloadPatriciaEssentials() {
    if (patEssentialsPreloaded || patAssetsRequested) return;
    patEssentialsPreloaded = true;
    for (const name of ['dialogue', 'intro', 'jab']) {   // V10.60: 'dialogue' added - the fight now OPENS on it (her pre-fight speech), with 'intro' needed moments later for the 3-2-1 countdown
        if (!patAtlas[name]) continue;
        const img = patAtlas[name].img;
        if (!img.src) img.src = `assets/characters/patricia/atlas/pat-${name}.webp?v=${PAT_ATLAS_VER[name] || 10600}`;
    }
}
function loadPatriciaAssets() {
    if (patAssetsRequested) return;
    patAssetsRequested = true;
    // V9.84: used to wait for img.decode() to finish before even STARTING createImageBitmap - two
    // decodes of the same giant sheet ran back-to-back instead of in parallel. That caused "her sword
    // swipe sometimes plays slow/blurry, sometimes fine": every draw call falls back to the raw <img>
    // (see drawChainAtlasFrame: `pack.bmp || pack.img`) until the bitmap is ready, and a cheat-skipped
    // fight (testing) gave zero lead time for it versus the real boss-intro screen's few extra seconds.
    // V9.86: firing ALL 9 sheets' decode() + createImageBitmap() at once (the V9.84 fix) traded that
    // for a worse bug - a concentrated CPU/memory spike (several sheets are 4000x3000-7000px; all 9
    // decoding + bitmap-uploading at the same instant is >1GB of transient image data on an 8GB Mac)
    // that stalls the main thread for a second or more. That stall is exactly what looks like "Olly
    // freezes, then a second later he's already on the floor and already hit" - gnow() keeps advancing
    // while the thread is blocked, so combat logic "catches up" to the real elapsed time the instant
    // rendering resumes. Loading a few sheets at a time keeps the spike small while still finishing
    // well before one-at-a-time sequential decoding did.
    // V9.94: intro + jab must load first — the fight opens in the 'intro' state, whose
    // fallback (patStand) returns jab frame 0. With the old insertion-order loading
    // (walk/lunge/lightning first), neither was ready when the fight started → invisible Patricia.
    // V10.60: 'dialogue' added at the front - the fight now actually opens on it (her pre-fight
    // speech plays before the 3-2-1 countdown, which is when 'intro' itself first takes over).
    const PRIORITY = ['dialogue', 'intro', 'jab'];
    const entries = [
        ...PRIORITY.filter(k => patAtlas[k]).map(k => [k, patAtlas[k]]),
        ...Object.entries(patAtlas).filter(([k]) => !PRIORITY.includes(k))
    ];
    const CONCURRENCY = 3;
    let next = 0;
    function startOne() {
        if (next >= entries.length) return;
        const [name, a] = entries[next++];
        const img = a.img;
        img.src = `assets/characters/patricia/atlas/pat-${name}.webp?v=${PAT_ATLAS_VER[name] || 10600}`;
        const afterDecode = () => {
            const src = (PAT_DESPILL[name] && window.CanvasRenderingContext2D) ? patDespillCanvas(img, name === 'lightning') : img;
            if (window.createImageBitmap) createImageBitmap(src).then(bmp => { a.bmp = bmp; startOne(); }).catch(() => startOne());
            else startOne();
        };
        img.decode?.().then(afterDecode).catch(afterDecode);
    }
    for (let k = 0; k < CONCURRENCY; k++) startOne();
}
const PAT_SCALE = 0.66;               // = the atlas scale, so she is never resampled
const PAT_STAND_OFF = 215, PAT_CHASE_SPEED = 280;   // V9.94: faster walk (was 210) — she felt too slow and sluggish to be a real threat   // V9.84: (was 185)   // V9.41: her legs were moving faster than she travelled
// V9.34: her clips were generated separately, so she was a different size in each. These multipliers (measured head-to-feet against the idle clip) make her the same size in every move.
// V9.44: the 'Salvagable?' jump clip's bounding box balloons as her limbs/hair fly out mid-jump (measured up to ~44% taller
// than her idle box by the box's final segment), which is why her hurt reactions looked "MASSIVE" compared to every other
// move. .84 reins the worst of that in without shrinking the first (already-normal-sized) segment too much.
// V10.60: 'intro' re-measured against the re-keyed pack (different source video, different crop) -
// her full standing height in it (anchor-to-head-top) works out to ~635 source px, vs ~438px on
// screen for every other pose (PAT_SCALE*PAT_SIZE_K*.885 applied to walk's own ~636px height) - solved
// for the K that lands 'intro' on that same ~438px so she doesn't change size switching in and out of
// the 3-2-1 countdown. 'dialogue' (new pack, new clip, ~678px standing height) measured and solved the
// same way.
const PAT_PACK_K = { walk: .885, intro: .890, dialogue: .833, stage2: .777, hurtm2: .802 };   // V10.61: stage2/hurtm2 measured & solved to match walk's ~433px screen height (stage2: 716px frames at scale 1.0 → .777; hurtm2: 560px frames at scale 0.8 → .802)
// V9.91: per Scarlett, the umbrella/purple-smoke intro clip reads as too large. Confirmed directly from the atlas's
// own anchor offsets - every intro frame's offY (feet-to-top distance, scale-independent) runs ~639 vs idle/lunge's
// ~566, a consistent ~13% oversize across the whole clip, not just one pose. 566/639 = .886 - coincidentally almost
// the exact correction already applied to walk, suggesting both were shot on a different camera zoom than the rest.
const PAT_SIZE_K = 1.18;   // V9.80: she reads as a boss now (was 1.0 and looked small next to Olly)
// V9.36: feet. How far (in source px) each grounded clip's feet sit below the idle pose's feet; the clip is shifted up/down by that so she never floats.
const PAT_FOOT_SRC = { walk: 5 };
// V9.82: the V9.81 fix stretched the clip's SECOND half evenly to fit the voice line, but that was still just a linear
// guess - it never looked at what the 65 frames actually show. They were inspected frame-by-frame: 0-26 is the
// impact and shocked stagger (mouth open from the HIT, not speech), 27-39 is a silent, composed kneel (mouth shut -
// the dramatic pause before she speaks), 40-54 is her actually talking while she rises (mouth open/moving), and
// 55-64 is her back on her feet, finished, mouth shut. The old version started the voice line at a flat 1700ms
// (mid-way through the still-silent kneel, mouth already shut) and stretched 28-64 as one block, so the audio
// started before her mouth opened and kept going well after it closed again. Now each real segment gets its own
// pace, and only the talking segment (40-54) is stretched to the voice line's actual length.
// V9.92: per Scarlett's playtest notes - the voice line was starting late (the silent kneel before
// it held too long), the kneel+speak transition itself read as rushed, and the standing hold at the
// end dragged and felt choppy. Tightened the silent kneel (shortens the dead-air wait before she
// speaks) and the closing hold (shortens the drag at the end); the speaking segment itself stays
// locked to the voice line's real length so her mouth never falls out of sync with the audio.
const PAT_STAGE2_SEG = [   // V10.49: rebuilt again from Scarlett's newest reference clip (65 atlas frames, every 3rd of 193 source).
    // Segment boundaries picked objectively from the packed atlas's own frame heights (not eyeballed): her
    // bbox height holds flat ~716-718 while standing, drops steadily as she lowers herself, then falls sharply
    // right where she settles onto her knee (frame 24, 604->550) and holds flat there through the kneel - that
    // flat stretch (24-47) is the kneeling/talking hold; it starts climbing again at 47 as she rises, and goes
    // flat again once she's back up in her aggressive stance (55 on).
    { from: 0, ms: 55 },    // standing + initial shocked reaction, slowed for dramatic effect per Scarlett: 8 frames × 55ms = 440ms
    { from: 8, ms: 75 },    // dropping to knees, same dramatic slow-mo: 16 frames × 75ms = 1200ms
    { from: 24, ms: 150 },  // kneeling hold/talking: 23 frames × 150ms = 3450ms — V10.64: stretched from 128ms/frame (2944ms total)
                            // so the voice line (2650ms) has time to finish before she rises. With 600ms delay before the
                            // voice starts, it ends at 600+2650=3250ms into the 3450ms kneel — she stays down 200ms after
                            // the line finishes, then rises.
    // V11.77: per Scarlett - her voice line finished before her mouth moved. Checked the frames: her lips stay closed until picture 37, where she opens her
    // mouth, then she talks through 37-46. So the kneel hold is split at 37: the closed-mouth part (24-36) stays 150ms a picture, and the talking part
    // (37-46) is a touch slower (175ms) so the whole ~1.7s line fits inside her talking, and the voice now starts when picture 37 appears (PAT_STAGE2_SPEAK_AT).
    { from: 37, ms: 175 },
    { from: 47, ms: 45 },   // rising back to feet: 8 frames × 45ms = 360ms — quick and punchy
    { from: 55, ms: 55 },   // aggressive battle stance hold: 10 frames × 55ms = 550ms — she glares, then lightning starts
    { from: 65, ms: 0 }
];
// V10.62: per Scarlett - "she starts speaking way before her mouth starts moving. Can we keep her
// on the ground for longer and push the speech back?" Changed from 300ms into kneel to 1200ms.
// V10.64: Scarlett reported "the voiceline hadn't even started when she was already getting back up."
// Root cause: 2200ms delay + 2650ms voice = 4850ms, but the kneel hold was only 2944ms — she was
// rising with 1900ms of speech still to go. Fix: cut delay to 600ms (still a dramatic beat) and
// stretched the kneel hold to 3450ms (150ms/frame) so voice finishes 200ms before she rises.
const PAT_STAGE2_SPEAK_AT = (() => {   // V11.77: the moment picture 37 (her mouth opens) appears, a hair early so the first sound lines up with the lips
    let t = 0;
    for (let i = 0; i < PAT_STAGE2_SEG.length - 1 && PAT_STAGE2_SEG[i].from < 37; i++) t += PAT_STAGE2_SEG[i].ms * (Math.min(37, PAT_STAGE2_SEG[i + 1].from) - PAT_STAGE2_SEG[i].from);
    return t - 40;
})();
const PAT_STAGE2_RISE_FROM = 47;   // V11.89: the picture of the half-health clip where she starts getting up: Scarlett's rise clip takes over here
const PAT_STAGE2_RISE_AT = (() => {
    let t = 0;
    for (let i = 0; i < PAT_STAGE2_SEG.length - 1 && PAT_STAGE2_SEG[i].from < PAT_STAGE2_RISE_FROM; i++) t += PAT_STAGE2_SEG[i].ms * (PAT_STAGE2_SEG[i + 1].from - PAT_STAGE2_SEG[i].from);
    return t;
})();
const PAT_RECOVER_CLIP_MS = 1000;   // V11.89: each recovery clip (24 pictures) plays in one second
const PAT_STAGE2_MS = PAT_STAGE2_RISE_AT + PAT_RECOVER_CLIP_MS + 50;
const PAT_HP = 300, PAT_STAGE2_HP = 150;
const PAT_FLOOR_SHIFT = 105;   // V9.31: Patricia's arena floor is lower than the Level 1 arena, so both fighters were floating; everything is drawn this far lower there
const PAT_OLLY_SCALE = 1.0;   // V9.84: back down - he now reads too big next to her (was 1.12, V9.82; 0.95, V9.30)
// V9.31: Patricia's clips are 24 fps video (41.7 ms per source frame). The V9.25 timings below assumed ~31 fps (some moves 2x), so every move played far too fast.
// Every number here is now source-frames x 41.7 ms, so she moves exactly as in the clips.
const PAT_WALK_FRAME_MS = 40, PAT_INTRO_FRAME_MS = 84;   // V9.80: quicker stride   // V9.80: new green-screen walk + intro clips   // V9.93: PAT_IDLE_FRAME_MS removed (old idle atlas deleted)   // V10.43: intro ping-pong loop slowed 20% per Scarlett (70 -> 84ms/frame)
// V10.99: where the umbrella tip is in each of the 73 intro frames, as [dx, dy] from her feet (found by scanning every frame for its lowest opaque pixel on the umbrella side)
// V11.43: umbrella tip per intro frame, [dx, dy] from her feet, re-measured from the frame art itself (old table put the tip ~120px too high). Same units as the atlas offsets: multiply by the render scale rs.
const PAT_INTRO_TIPS = [[-198,-22],[-198,-24],[-198,-24],[-198,-24],[-198,-24],[-198,-22],[-198,-22],[-198,-22],[-198,-22],[-198,-22],[-198,-22],[-198,-22],[-197,-22],[-197,-22],[-197,-22],[-197,-22],[-198,-22],[-198,-22],[-197,-23],[-197,-26],[-198,-26],[-201,-30],[-236,-37],[-274,-44],[-319,-57],[-340,-64],[-350,-66],[-342,-62],[-301,-47],[-254,-37],[-188,-30],[-174,-33],[-213,-39],[-269,-43],[-337,-65],[-351,-70],[-322,-55],[-272,-35],[-194,-28],[-178,-32],[-237,-36],[-296,-45],[-350,-66],[-355,-70],[-313,-50],[-262,-30],[-191,-25],[-178,-31],[-224,-38],[-274,-42],[-325,-55],[-338,-63],[-332,-60],[-304,-57],[-248,-39],[-203,-26],[-203,-23],[-203,-26],[-204,-22],[-205,-22],[-206,-22],[-205,-22],[-206,-22],[-205,-22],[-206,-22],[-205,-22],[-204,-22],[-204,-22],[-205,-22],[-204,-22],[-205,-22],[-204,-22],[-204,-22]]
const PAT_INTRO_BASE_W = 418;   // V10.60: re-measured against the re-keyed 'intro' pack's OWN frame table (its resting width is 417-420px, not the old pack's 524 - the two clips were never the same geometry, just coincidentally similar usage) - her resting frame width (arms at her side, between twirls); see the smoke-gating note in drawPatriciaCombat
const PAT_INTRO_TIP_DX = -353, PAT_INTRO_TIP_DY = -184;   // V10.60: re-measured the same way as before (cropped the actual twirl-frame atlas tile, found the umbrella's tip pixel, offset from the frame's own offX/offY) against the re-keyed pack - the old numbers (-294,-16) were measured against the old, now-replaced pat-intro.webp and don't line up with this one's different crop/framing
const PAT_LUNGE_WINDUP_FRAMES = 37, PAT_LUNGE_WINDUP_MS = 1500, PAT_LUNGE_STRIKE_FRAMES = 24, PAT_LUNGE_FRAME_MS = 48, PAT_LUNGE_HIT_AT_MS = 290;
const PAT_LUNGE_DAMAGE = 12, PAT_LUNGE_RANGE = 540, PAT_LUNGE_PUSH = 36;   // V9.93: damage pass per Scarlett, so Patricia clearly hits hardest in the game - was 12
// V10.59: was 360 - too short to ever register at the ~450px distance the blade-measurement in
// patBehindX found to be her actual ideal/aimed-for position (standing still, last third of the blade),
// so the "ideal" position would have whiffed the mechanical hit entirely. Bumped past that with a little
// slack (480, just short of the blade's true full-tip reach of ~493px) rather than matching it exactly.
const PAT_LUNGE_STRIKE_DY_NUDGE = 115;   // V10.46: raised from 72 — per Scarlett, still hitting too high at 72. Needs a playtest check, not a measured number (the blade's real position isn't tracked anywhere, so this is tuned by eye).
    const PAT_JAB_DY_NUDGE = 78;   // V10.64: was 155, far too low per Scarlett ("she needs to be raised 50%"). 78 ≈ 155 * 0.5. The attack should just touch Olly's head so when he crouches it misses.
    const PAT_NUDGE_FADE_MS = 300;  // V10.63: smooth fade-out time when a nudged state ends, so she doesn't snap back to full height
    // V10.76: per Scarlett - going straight up and down looked like poor animation; crouching on the diagonal looks
    // better. So she now takes a small step while she drops and while she rises, hidden in purple smoke.
    const PAT_NUDGE_IN_MS = 140;    // how long the drop into a strike takes (was instant). Kept under the jab's 135ms fire point + a hair, so the spray still leaves the tip
    const PAT_STEP_DX = 45;         // how far (px) she steps forward as she drops or rises
    const PAT_TRANS_SMOKE_MS = 1200;   // how long each transition puff lasts, start to fully faded (V10.66 was 750 - "slightly jumpy")
const PAT_JAB_WINDUP_MS = 1000, PAT_JAB_WINDUP_FRAMES = 23, PAT_JAB_STRIKE_FRAMES = 16, PAT_JAB_FRAME_MS = 45, PAT_JAB_HIT_IDX = 3;   // V9.80 umbrella jab
// V11.43: where the umbrella tip really is in each strike picture of the jab clip (atlas pictures 23-38), [dx, dy] from her feet in the atlas's own units (measured
// from the art: leftmost opaque pixels). The old spray used picture 26's tip for the whole attack, but she holds a later pose where the tip is ~19 units further out and ~21 units HIGHER
// - that is why the spray came out "slightly beneath the tip". The spray now follows the tip picture by picture.
const PAT_JAB_TIPS = [[-378,-176],[-433,-251],[-480,-357],[-493,-377],[-500,-391],[-505,-399],[-510,-401],[-512,-402],[-512,-402],[-513,-401],[-513,-399],[-513,-398],[-512,-398],[-512,-398],[-512,-398],[-512,-398]];
// V11.43: the spray only hurts from the umbrella tip OUTWARD (the hit zone starts 35px before the tip). At rest the tip is 512 x 1.05 (her sprite is drawn 5% wide) x 0.779 (her screen size) = about 419px in
// front of her. The old standoff of 280px put Olly BEHIND the tip, under the umbrella, so the spray went over his head. She now stands so Olly is PAT_JAB_STANDOFF_PAST_TIP px beyond the tip.
const PAT_JAB_TIP_REACH = 512 * 1.05 * 0.66 * 1.18, PAT_JAB_STANDOFF_PAST_TIP = 130;
const PAT_JAB_DAMAGE = 9, PAT_JAB_RANGE = 340, PAT_JAB_PUSH = 22;   // V9.93: damage pass per Scarlett - was 9
// V10.32: the jab is a SPRAY of several small glass shards leaving the umbrella in a quick burst, not
// one orb - per Scarlett ("a line of sparks of purple... duck underneath it"). Same speed/height/duck
// window as the old orb (so the balance she already approved doesn't shift), just drawn as many pieces
// fanning out together instead of one ball. One hit still ends the whole spray - no double-dipping.
const PAT_SPRAY_BAND = 24;   // half-height of the stream's chest-height band
// V10.76: per Scarlett - standing in the spray only ever hurt once; after that you could stand in it for free,
// which read as "touching the spray but no damage". Now it keeps hurting every PAT_SPRAY_REHIT_MS while you stand in it.
const PAT_SPRAY_REHIT_MS = 600, PAT_SPRAY_REHIT_DAMAGE = 5;
// V10.57: per Scarlett (Dec 3) - "it's not just a thing that shoots out and goes away, it's a constant
// stream" (her comparison: Ninja Warrior's swinging barriers, or a hose - you have to STAY ducked for a
// real stretch of time, not one quick dodge). EXTEND is how fast it reaches full length once she fires,
// RETRACT is how fast it collapses back when the attack ends, REACH is how far out it extends from the
// umbrella tip - comfortably past PAT_JAB_RANGE (340) so it always reaches Olly at any legal engage range.
const PAT_STREAM_EXTEND_MS = 110, PAT_STREAM_RETRACT_MS = 160, PAT_STREAM_REACH = 820;
// V11.43: the danger zone runs from 35px before the tip out to the stream's full reach (+35 at the far end). The ring is an oval with that length, centred halfway along it.
const PAT_JAB_ZONE_START = PAT_JAB_TIP_REACH - 35, PAT_JAB_ZONE_LEN = PAT_STREAM_REACH + 70;
const patJabZoneX = (x, face) => x + (face === 'left' ? -1 : 1) * (PAT_JAB_ZONE_START + PAT_JAB_ZONE_LEN / 2);
// V10.58: per Scarlett (Dec 3) - the old post-strike hold (200ms) was "too short" to register as anything
// happening; she wants Patricia held in the final umbrella-up pose, spray and all, for a lot longer so the
// player has real time to duck-and-close rather than it being over in a blink. Shared by the firing code
// (streamDurationMs below) and the recovery trigger, so the two always stay in lockstep.
const PAT_JAB_HOLD_MS = 2200;   // V11.43: +0.5 s per Scarlett (was 1700)
//   // V10.99: spray lasts longer so a crouching Olly has time to walk up the beam
const VEIL_IMMUNITY_MS = 10000;   // V10.36: per Scarlett, 5s felt too short to matter - bumped to 10s
const PAT_SMOKE_FRAME_MS = 125, PAT_SMOKE_FRAMES = 21, PAT_SMOKE_GONE_AT_MS = 560, PAT_SMOKE_REAPPEAR_AT_MS = 1600;   // V9.45: she vanishes twice as fast (was 1120 / 2100)
const PAT_VSTRIKE_APPEAR_MS = 280, PAT_VSTRIKE_DAMAGE = 21;   // V9.93: damage pass per Scarlett - her signature hit, was 15, now clearly the hardest single hit in the game
const PAT_LIGHT_WINDUP_FRAMES = 14, PAT_LIGHT_WINDUP_MS = 720, PAT_LIGHT_FRAMES = 9, PAT_LIGHT_FRAME_MS = 167;
const PAT_LIGHT_RANGE = 620;   // V9.93: bumped from 520 — per Scarlett lightning felt like it did nothing; wider range + higher DPS makes it a real threat you have to respect, while still escapable by running
// V9.34: the lightning clip ends with her floating, so the discharge frames now loop for a while, then she settles back down (windup frames played in reverse).
// V9.82: redesigned from one instant hit into a damage-over-time floor hazard, per feedback - jumping anywhere, even
// staying inside the zone's x-range, used to make you fully immune the moment your feet left the ground; now only the
// instant you're actually airborne is safe, and landing back in the zone resumes the tick. The loop is stretched to a
// full ping-pong cycle (was cut short mid-cycle) so there's a real window to camp in it and get punished for it.
// V10.62: per Scarlett - "the loop feels off, maybe like it's a bit too fast and it's skipping
// some frames." Slowed from 50ms/frame to 75ms/frame. The loop duration stays at 1500ms so the
// attack is active for the same total time (fewer visual cycles but each one reads clearly).
const PAT_LIGHT_SLAM_MS = 170, PAT_XFADE_LIGHT_MS = 650;   // V10.77: the slam into the ground (4 new full-speed pictures)
// V11.43: per Scarlett - the clip never comes back down (she was still in mid-air when it ended, then flashed to the floor). So after the lift-off
// (pictures 30-46) the same pictures now play BACKWARDS, 46 down to 14, so she spins back the other way and lands; then the wind-up (13 down to 0) plays
// backwards as the settle. 47 -> 40 ms a picture (slightly quicker, as asked). Total = slam 170 + discharge bounce 500 + lift 17x40 + return 33x36.
// V11.77: per Scarlett - the landing and the drop back to the normal sprites felt rushed, and the attack overall was a touch slow. Reworked the pacing:
// the bolt loop is now one clean bounce (forward, back, forward = 33 pictures at 24ms) that ends exactly on picture 29, where the lift-off starts, so
// there is no jump between them; the lift is a little quicker (28ms), the landing is a little quicker too (30ms) but the final settle onto the ground
// is a lot slower (520 -> 820ms), and the dissolve into her normal standing pose is longer (see PAT_XFADE_LIGHT_MS).
const PAT_LIGHT_PIC_MS = 28, PAT_LIGHT_PP_MS = 33 * 24, PAT_LIGHT_REV_PIC_MS = 30, PAT_LIGHT_LOOP_MS = 170 + 33 * 24 + 17 * 28 + 33 * 30, PAT_LIGHT_SETTLE_MS = 820, PAT_LIGHT_HIT_WINDOW_MS = 620;
// V10.64: settle was 300ms — too fast, looked like she "flashed" back to the ground. 520ms gives
// each of the 11 reverse frames ~47ms (vs ~27ms before), so the descent reads as a smooth landing.
// V9.84: a flat tick (same damage anywhere in the ring) read as "standing right in the visible
// lightning and taking nothing" whenever you were grounded near the ring's outer edge between ticks -
// per Scarlett, it should instead be continuous damage-per-second that scales with how close you are
// to her (worst right at her feet, falling off to the ring's rim), with 0 the instant you're actually
// outside PAT_LIGHT_RANGE. PAT_LIGHT_DPS_MIN is deliberately not 0 - the rim is still "in the lightning"
// and should still visibly hurt a little, not feel like a dead zone just inside the line.
const PAT_LIGHT_DPS_MAX = 19, PAT_LIGHT_DPS_MIN = 5;   // V9.93: doubled from 14/3 — lightning was doing almost no visible damage per Scarlett
const PAT_LIGHT_STUN_AT_MS = 3000, PAT_LIGHT_STUN_MS = 900, PAT_LIGHT_STUN_DAMAGE = 4;   // 3 continuous seconds in the zone -> stunned + a damage spike (V11.71: Olly plays the electric-shock clip for this stun)
// V9.41: her four hurt reactions are the jumps in the 'Salvagable?' clip (atlas 'salv' = source frames 4-52). [first, last] indexes into that atlas.
// PAT_HURT_DY = how far (source px) each piece's first frame sits below the standing line, so every reaction starts with her feet on the floor.
// V9.80: hurt reactions. Light hit = a flinch on whatever she is doing (no animation: the crouch looked like a leap). Medium (several punches quickly) and Heavy use single poses of the 'Salvagable?' clip
// as [atlas index, ms] steps that cross-fade into each other and HOLD the last pose (atlas index = source frame - 4). No hopping frames.
const PAT_HURT_SEQ = Array.from({ length: 21 }, (_, i) => [i, i === 20 ? 160 : 34]);   // V9.80: ~0.8s, not ~1.6s - you can no longer just keep hitting her while she's frozen   // V9.80: her ONE hurt reaction ('hurtm' pack, 21 frames, ~1.3 s, then she holds the last pose). Used when she is interrupted, stunned, and at half health.
// V10.60: per Scarlett's new hurt clip ('hurtm2', 73 frames - she staggers back clutching her chest,
// hand coming up at the end). 21 indices spread evenly across all 73 of its frames (same timing as
// PAT_HURT_SEQ - both sum to the same 840ms - only which pack/pose shows at each step differs), so a
// hit now plays one of the two reactions at random (see patBeginHurt) instead of always the same one.
// V10.62: per Scarlett - hurtm2 animation plays too fast, "she does do more than just put her fist up
// but the animation is playing too quickly for that to be clear." Doubled the sample count (42 steps
// instead of 21) and slowed each step from 34ms to 42ms, so the full sequence runs ~1.76s instead of
// ~0.84s - long enough to clearly see the stagger-back-and-clutch motion. The final frame is held a
// beat longer (200ms) so she doesn't snap back to walking instantly.
// V10.77: per Scarlett - it went from hunched over to standing and shaking her fist too quickly. Built from three
// stretches of the clip (checked frame by frame): 0-33 she staggers and clutches (every 2nd frame, 42ms), 34-46 she
// straightens up and raises her fist (EVERY frame, 70ms each - about 0.9s instead of 0.3s), 48-72 the fist shake
// (every 3rd frame, 50ms), last pose held 200ms. About 2.3s in all (was 1.76s).
const PAT_HURT_SEQ2 = [
    ...Array.from({ length: 12 }, (_, i) => [i, 75]),          // V10.99: the impact / stomach grab (frames 0-11), every frame, slow
    ...Array.from({ length: 11 }, (_, i) => [12 + i * 2, 55]),  // frames 12-32, every 2nd
    ...Array.from({ length: 13 }, (_, i) => [34 + i, 48]),
    ...Array.from({ length: 9 }, (_, i) => [48 + i * 3, 50]),
    [72, 200]
];
const PAT_HURT_SEQS = { medium: PAT_HURT_SEQ, heavy: PAT_HURT_SEQ };
const PAT_STUN_MS = 3000;   // V9.99b: 3 seconds per Scarlett — enough to land a full combo (1-2-3 punch + heavy) if you're quick
const PAT_STUN_HITS = 3, PAT_STUN_WINDOW_MS = 4500, PAT_STUN_COOLDOWN_MS = 120000;   // V9.99c: 3 clean hits in 4.5s; can only be stunned once every 2 min
const patSeqMs = (q) => q.reduce((a, e) => a + e[1], 0);
const PAT_HURT_SEGS = [[0, 10], [11, 21], [22, 34], [35, 48]], PAT_HURT_DY = [1, -9, 42, 119], PAT_HURT_FRAME_MS = 48, PAT_HURT_GRUNTS = ['grunt-4', 'grunt-7', 'grunt-3', 'grunt-8'];
const PAT_DEFEAT_HOLD_MS = 450;   // no death animation any more: she freezes for a beat, then the death cutscene plays
// V10.46: PAT_PATTERN_1/2 removed - they were dead code (never referenced anywhere; the real attack
// selection is the weighted patChooseAttack below), and both still listed 'lunge' as a standalone
// move, which per Scarlett is being scrapped as its own attack and kept only inside the
// vanish/smoke/vstrike combo.
// V9.80: the reward chest (Patricia's chest) opening clip, 97 frames at 24 fps (tools/build_chest.py)
const chestPack = { img: new Image(), frames: CHEST_ATLAS_DATA.frames.map(f => [f[0], f[1], f[2], f[3], f[4] / 0.28, f[5] / 0.28]), scale: 0.28 };   // V9.80: the table's offsets are in atlas pixels; the draw multiplies by the scale, so they are pre-divided (the chest used to sit too low and off to one side)
const CHEST_FRAME_MS = 1000 / 24, CHEST_REWARDS_AT_MS = 4200;   // V9.99c: let the 97-frame chest animation fully finish (~4042ms) before rewards pop up
const chestVinesImg = new Image(); chestVinesImg.src = 'assets/environment/chest-vines.webp?v=11940';   // V9.80: wisteria vine art to drape over the chest's cut-off base

export function createPatriciaFight(S) {
    const { CHAIN_FLOOR_Y, COMBAT_W, applyZombieDamage, drawSpeechBubble, endCombat, held, isChainFight, isPatriciaFight, queueRingTutorial, ui, updateChainStunMeter } = S;
    // ------------------------------------------------------------------
    // V9.25: PATRICIA (Level 1 boss). Same finite-state style as the Goths.
    // 300 HP, two stages (stage 2 starts at 150 HP and is also the retry checkpoint).
    // Moves: LUNGE (red ring: dodge or jump), SWORD COMBO x3 (red: dodge or jump), VANISH STRIKE (purple smoke,
    // she reappears on the other side of Olly), LIGHTNING SLAM (yellow: only jumping avoids it). Stage 2 adds lightning.
    // ------------------------------------------------------------------
    let patStage = 1, patStep = 0, patFace = 'left', patHitsDone = 0, patDoneOnce = false, patStage2Spoke = false;
    let patVanishX = 0, patPlayerNoteAt = 0, patLastHurtGrunt = -1e9, patMoving = false, patMoveUntil = 0;
    // ---- V9.31: Patricia's voice lines. One voice at a time (a line never talks over another); attack grunts give way to lines. ----
    // Line -> length in ms. Which moment plays which line is decided in patSay(...) calls below (search "patSay").
    const PAT_VOICE_MS = { 'hey': 630, 'ugh-stop-it': 2010, 'nice-try': 1930, 'nice-try-cutie': 2530, 'who-do-you': 2900, 'pay-for-that': 1750, 'not-funny': 2200, 'kill-you': 5040, 'trying-hard': 2430,
    // Audio swap (21 Dec): Scarlett's replacement 'You'll pay for that' mp3 - the speech ends at ~1.7s (file 2.19s), so 1750 here and the bubble stays 1900ms.
    // V10.49: 'pay-for-that' was 2900 (the raw mp3 file's length) - measured the actual waveform (ffmpeg
    // silencedetect) and she really only speaks for ~2.63s; the file has ~0.2s of trailing silence after that.
    // Using the file length made the half-health kneel hold run on in silence for that last ~0.25s. 2650 instead.
        'grunt-1': 290, 'grunt-3': 620, 'grunt-4': 240, 'grunt-5': 890, 'grunt-6': 310, 'grunt-7': 410, 'grunt-8': 430, 'grunt-9': 1010 };
    const PAT_GRUNTS = ['grunt-1', 'grunt-3', 'grunt-4', 'grunt-5', 'grunt-6', 'grunt-7', 'grunt-8', 'grunt-9'];
    let patVoiceUntil = 0, patVoiceLast = {}, patVoiceOnce = {}, patLastGrunt = '', patVoiceIsGrunt = false, patLastAnyLine = 0, patStage2At = -1e9;
    function patVoiceReset() { patPunchLog = []; S.patEvadeLog = []; patJumpLog = []; patLastKind = ''; patCounter = false; patVoiceUntil = 0; patVoiceLast = {}; patVoiceOnce = {}; patLastGrunt = ''; patVoiceIsGrunt = false; patLastAnyLine = gnow(); patStage2At = -1e9; preloadSfx(Object.keys(PAT_VOICE_MS).map(n => 'patricia-' + n)); }
    // opts: cd = min ms before the SAME line repeats, chance = 0..1, once = key (only ever plays once per fight), gap = quiet ms needed after the previous voice
    function patSay(name, opts = {}) {
        if (!isPatriciaFight() || S.zombieDeathStarted || S.playerDeathTriggered || S.patSpeech || (typeof S.prefight !== 'undefined' && S.prefight && !S.prefight.ready)) return false;
        const nowMs = gnow();
        if (opts.once && patVoiceOnce[opts.once]) return false;
        if (nowMs < patVoiceUntil + (opts.gap ?? 500) && !(patVoiceIsGrunt && !PAT_GRUNTS.includes(name))) return false;   // a real line may cut off an attack grunt
        if (opts.cd && nowMs - (patVoiceLast[name] || -1e9) < opts.cd) return false;
        if (opts.chance !== undefined && Math.random() > opts.chance) return false;
        if (opts.once) patVoiceOnce[opts.once] = 1;
        patVoiceLast[name] = nowMs; patVoiceUntil = nowMs + (PAT_VOICE_MS[name] || 1500); patVoiceIsGrunt = false; patLastAnyLine = nowMs;
        playVoiceLine('patricia-' + name, 1);   // V9.81: exclusive voice channel - never overlaps a still-playing line
        return true;
    }
    function patGrunt() {
        if (!isPatriciaFight() || S.zombieDeathStarted || gnow() < patVoiceUntil) return;
        let g; do { g = PAT_GRUNTS[Math.floor(Math.random() * PAT_GRUNTS.length)]; } while (g === patLastGrunt && PAT_GRUNTS.length > 1);
        patLastGrunt = g; patVoiceUntil = gnow() + PAT_VOICE_MS[g]; patVoiceIsGrunt = true; playVoiceLine('patricia-' + g, .95);
    }
    function initPatricia(resume) {
        loadPatriciaAssets();
        patVoiceReset();
        patDeathPrep();   // V9.42: load the death cutscene in the background so it can start the instant she falls
        S.patReward = null;
        patSpark = null; patSparkShards = null;
        patLightStandMs = 0; patLightDmgAccum = 0; S.playerStunUntil = 0;
        S.patLastStunAt = 0; S.chainStunHits = 0; S.patStunning = false; S.chainStunLastHit = 0;   // V10.99: a retry starts with a fresh stun meter and no stun cooldown
        clearChainLastGood();   // V9.39: never show the Chain Goth's last frame (the dead chain on the floor) before Patricia's art has loaded
        patStage = resume ? 2 : 1;
        patStep = 0; patHitsDone = 0; patDoneOnce = false;
        S.zombieCombatX = COMBAT_W - 320;
        // V9.83: this used to hardcode patFace = 'left' here, no matter where Olly actually stood.
        // 'intro' is a locked facing state (V9.82) so she no longer flips mid-clip, but that also means
        // whatever she's facing the instant the intro starts is what she's stuck with for the whole
        // clip - and 'left' is only right if Olly happens to already be left of her. Base it on his
        // real position instead, so the intro starts facing the right way instead of a coin flip.
        patFace = S.player.x < S.zombieCombatX ? 'left' : 'right';
        S.zombieCombatState = 'intro';
        S.zombieCombatStateStart = gnow();
        S.zombieCombatNextDecision = Infinity;
        S.zombieCombatAttackType = 'none';
        S.enemyLeaving = null;
        S.zombieDeathStarted = false;
        if (resume) {
            S.combatHp = PAT_STAGE2_HP;
            const t = gnow();
            S.prefightHold = false;
            S.zombieIntroActive = true;
            S.zombieIntroStart = t;
            S.zombieIntroEndAt = t + ZOMBIE_INTRO_TOTAL_MS;
            S.enemyAttackPhase = 'intro';
        }
    }
    function patGone() {   // while she is a cloud of smoke Olly cannot hit her
        return isPatriciaFight() && S.zombieCombatState === 'smoke' && (gnow() - S.zombieCombatStateStart) >= PAT_SMOKE_GONE_AT_MS && (gnow() - S.zombieCombatStateStart) < PAT_SMOKE_REAPPEAR_AT_MS;
    }
    function patInvuln() { return (isPatriciaFight() && (S.zombieCombatState === 'smoke' || S.zombieCombatState === 'lightning')) || (isChainFight() && S.zombieCombatState === 'slam'); }   // V9.80: yellow (lightning, slam) and purple (smoke) = she takes no damage at all
    function patSide() { return S.player.x >= S.zombieCombatX ? 1 : -1; }
        function patBeginAttack(kind, nowMs) {
        if (kind !== 'vanish') patGrunt();   // V9.31: an effort grunt as she starts each attack
        patFace = patSide() < 0 ? 'left' : 'right';
        patHitsDone = 0;
        S.zombieCombatAttackHit = false;
        S.zombieCombatAttackType = kind;
        S.zombieCombatStateStart = nowMs;
        S.enemyAttackPhase = 'windup';
        S.chainSwipeAim = patSide();
        if (kind === 'lunge') {
            S.zombieCombatState = 'lunge'; queueRingTutorial('red');
            // (no chain noises for Patricia)
            ui.combatStatus.textContent = 'Patricia raises her sword. DODGE or JUMP!';
        } else if (kind === 'jab') {
            // V10.37: per Scarlett, switched back to the mechanically-correct 'duck' tutorial card
            // (jumping won't help - hold Crouch) - the generic pink "dodge or jump" card was actively
            // teaching the wrong dodge for this attack, which is the likely cause of her "it hits me
            // even when I jump" report. The ring itself still draws pink (duck shares pink's RGB -
            // see ATTACK_RING_RGB) - only the one-time pop-up text/kind changes.
            S.zombieCombatState = 'jab'; queueRingTutorial('duck');
            ui.combatStatus.textContent = 'Umbrella jab! Crouch to duck under it, or hit her first to stop it.';
        } else if (kind === 'lightning') {
            S.zombieCombatState = 'lightning'; queueRingTutorial('yellow');
            // (no chain noises for Patricia)
            ui.combatStatus.textContent = 'Lightning! The whole floor is dangerous. JUMP!';
        } else {   // vanish
            S.zombieCombatState = 'smoke'; queueRingTutorial('purple');
            patVanishX = patBehindX();   // V9.36: this is only where she is heading NOW; it follows Olly until she appears
            // (no chain noises for Patricia)
            ui.combatStatus.textContent = 'Patricia vanishes in smoke. Watch where she appears!';
        }
    }
    // V9.36: she reads Olly. Recent behaviour changes what she does (see the weights below).
    let patPunchLog = [], patJumpLog = [], patLastKind = '', patWasAir = false, patCounter = false;
    function patNote(arr, nowMs) { arr.push(nowMs); while (arr.length > 8) arr.shift(); }
    function patRecent(arr, ms, nowMs) { return arr.filter(t => nowMs - t < ms).length; }
    function patBehindX() {   // directly behind Olly (the side he is NOT facing), always from his live position
        // V10.58: per Scarlett - "if I just stand still and let her attack me, this is where she aims...
        // the sword is nowhere near me... it also doesn't look right that she's jumping over me." She was
        // reappearing only 150px from Olly, and the in-state tracking during 'vstrike' is a no-op below
        // that (its own threshold is 200px) - so she stayed essentially on top of him the whole swing.
        // V10.59: 300px (the first attempt) still wasn't right either, per her follow-up: "patricia's ideal
        // position... should be that the last 3rd of the blade hits olly as a real sword would." Measured
        // this properly instead of guessing again - cropped the real hit-instant frame of the swing
        // (atlas frame 43 of pat-lunge.webp, the frame playing exactly at PAT_LUNGE_HIT_AT_MS, where the
        // blade is at full extension) and found the hilt/guard at local x≈280 and the tip at the very edge
        // of the sprite, local x≈0; both converted to world distance from her anchor the same way the
        // umbrella-tip math does (offX, then * PAT_SCALE*PAT_SIZE_K * the extra CHAIN_WIDTH_STRETCH the
        // draw call applies to x only) - that's a blade reaching from ~264px to ~493px out from her, so
        // its last third sits at roughly 417-493px out, centre ≈450px. That's PAT_LUNGE_RANGE's new value
        // too (see its own definition) - the old 360px range wouldn't even have registered a hit at the
        // position that actually looks right.
        const dir = S.combatFacing === 'left' ? 1 : -1;
        let x = S.player.x + dir * 450;
        if (x < 170 || x > COMBAT_W - 170) x = S.player.x - dir * 450;
        return Math.max(170, Math.min(COMBAT_W - 170, x));
    }
    function patFrozen() { return isPatriciaFight() && S.zombieCombatState === 'stage2'; }
    function patChooseAttack(nowMs, forced) {
        const gap = Math.abs(S.player.x - S.zombieCombatX);
        const punches = patRecent(patPunchLog, 3000, nowMs), evades = patRecent(S.patEvadeLog, 10000, nowMs), jumps = patRecent(patJumpLog, 5000, nowMs);
        // V10.46: 'lunge' (sword swipe) removed as a standalone pick, per Scarlett - it's "incredibly
        // glitchy and laggy" on its own and only looks good as the strike at the end of the vanish/
        // smoke combo (patBeginAttack's 'vanish' branch -> 'smoke' -> 'vstrike', unaffected by this).
        const w = { jab: 3, vanish: 2, lightning: patStage === 2 ? 2.5 : 0 };
        if (gap > 270) { w.jab = 0; w.vanish += 3; }   // too far to swing at him: teleport in with vanish
        else if (gap < 200) { w.jab += 3; }
        if (punches >= 3) w.jab += 6;                                 // he is spamming punches: punish it
        if (jumps >= 2) { if (w.lightning) w.lightning += 7; }   // he keeps jumping: lightning only hits jumpers' landing
        if (evades >= 2) w.vanish += 4;                                // he keeps dodging: go around him
        if (w[patLastKind]) w[patLastKind] *= .2;                       // never the same move twice in a row
        let next = forced;
        if (!next) {
            let tot = 0; for (const k in w) tot += Math.max(0, w[k]);
            let r = Math.random() * tot; next = 'jab';
            for (const k in w) { const v = Math.max(0, w[k]); if (r < v) { next = k; break; } r -= v; }
        }
        patLastKind = next; patStep++;
        patBeginAttack(next, nowMs);
    }
    function patToRecover(nowMs, ms) {
        S.zombieCombatState = 'recover';
        S.zombieCombatStateStart = nowMs;
        S.zombieRecoveryDuration = ms;
        S.enemyAttackPhase = 'recover';
        S.zombieCombatAttackType = 'none';
    }
    function patDamage(dmg, range, push, name, nowMs, ignoreAir = false, ignoreDodge = false, facing = null) {
        applyZombieDamage(dmg, range, push, nowMs, name, ignoreAir, ignoreDodge, facing);
    }
    function onPatriciaHit(nowMs, heavy) {
        // V9.30: no zombie groans for Patricia (her own hurt voice lines are still to come)
        patHitKickAt = nowMs;
        if (patStage === 1 && S.combatHp <= PAT_STAGE2_HP && S.combatHp > 0) { patStartStage2(nowMs); return; }   // V9.36: the hit that takes her to half health
        const st = S.zombieCombatState;
        if (!heavy) { patNote(patPunchLog, nowMs); if (patRecent(patPunchLog, 3000, nowMs) >= 3 && (st === 'chase' || st === 'recover' || st === 'ready')) patCounter = true; }
        // V9.31 voice: a heavy hit makes her complain; the first one earns "who do you think you are"; light punches only sometimes get a "hey" / "ugh".
        if (heavy) { if (!patSay('who-do-you', { once: 'firstHeavy', gap: 0 }) && !patSay('ugh-stop-it', { cd: 9000, gap: 0 })) { patVoiceUntil = 0; patGrunt(); } }   // a Heavy hit always gets a sound
        else if (S.combatHp <= PAT_HP * .25 && patSay('not-funny', { once: 'lowHp', gap: 0 })) { }
        else if (!patSay(Math.random() < .5 ? 'hey' : 'ugh-stop-it', { cd: 7000, chance: .4 })) { if (Math.random() < .4 && nowMs - patLastHurtGrunt > 1300) { patLastHurtGrunt = nowMs; patGrunt(); } }
        // V9.39: every hit makes her flinch (a punch = short flinch, Heavy = the long one). Mid-attack she only flinches during the WIND-UP (before the strike lands).
        const e = nowMs - S.zombieCombatStateStart;
        const jabWind = st === 'jab' && e < PAT_JAB_WINDUP_MS;   // V9.80: the pink jab CAN be interrupted during its wind-up
        // V10.59: per Scarlett - "you duck, crouch and walk over to her, and you hit her, and that's what
        // makes the purple spray stop." The jab's whole post-windup spray phase used to be uninterruptible
        // (only the windup could be flinched) - extended that to cover the live stream too, since landing
        // a hit on her mid-spray is now the ONLY thing meant to cut the attack short (see updatePatSpark,
        // which no longer ends it just because it touched Olly).
        const jabActive = st === 'jab' && !jabWind && patSpark && !patSpark.dead;
        // V10.60: per Scarlett - "she only has a hurt reaction sometimes when you hit her...
        // she needs to react every time that you hit her, otherwise it just confuses the
        // player." Root cause: canFlinch (which gates the actual hurt-POSE reaction, not just
        // the little camera-kick above) used to be true ONLY during the jab's windup/active
        // phases - so the by-far-commonest case, hitting her while she's simply standing,
        // chasing or recovering between attacks, played no hurt pose at all. Added those idle
        // states here so she always strikes her hurt pose on a landed hit. A committed "red"
        // attack (vstrike's actual swing) is deliberately left out, same as before - it still
        // can't be interrupted, hits still do damage, she still gets the little kick wobble.
        const idle = st === 'chase' || st === 'recover' || st === 'ready';
        const canFlinch = jabWind || jabActive || idle;   // V9.80: a red attack (lunge, combo) can never be interrupted, hits still do damage
        // V9.99c: 3 clean hits in 4.5s stun her, but only once every 2 minutes
        if (st !== 'phurt' && st !== 'death' && !patInvuln() && nowMs - S.patLastStunAt >= PAT_STUN_COOLDOWN_MS) {
            if (nowMs - S.chainStunLastHit > PAT_STUN_WINDOW_MS) S.chainStunHits = 0;
            S.chainStunHits += heavy ? 2 : 1;
            S.chainStunLastHit = nowMs;
            if (S.chainStunHits >= PAT_STUN_HITS) { startPatStun(nowMs); return; }
        }
        // a hit during the pink jab's wind-up (or now, its live spray) stops it: she plays her hurt reaction once
        if (canFlinch) {
            if (jabActive) { patSpark = null; patSparkShards = null; }   // V10.59: landing the hit is what ends the spray now, not the spray touching Olly
            S.patStunning = false; patBeginHurt(nowMs);
            patHurtMs = patSeqMs(patHurtSeqActive);   // V10.62: set AFTER patBeginHurt picks the sequence, so the duration matches whichever animation was chosen (PAT_HURT_SEQ2 is ~1.96s vs PAT_HURT_SEQ's ~0.84s)
        }
    }
    function patBeginHurt(nowMs) {
        patHurtLvl = 'medium';
        // V10.60: per Scarlett's new hurt clip - alternate between the two reactions at random, but
        // only pick the new one ('hurtm2') once it's actually downloaded; otherwise fall back to the
        // original so a hit never risks freezing on a stale frame while it loads in the background.
        const hurtm2Ready = patAtlas.hurtm2?.img?.complete && patAtlas.hurtm2.img.naturalWidth;
        const useAlt = hurtm2Ready && Math.random() < .5;
        patHurtPack = useAlt ? patAtlas.hurtm2 : patAtlas.hurtm;
        patHurtSeqActive = useAlt ? PAT_HURT_SEQ2 : PAT_HURT_SEQ;
        if (nowMs >= patVoiceUntil) { patVoiceUntil = nowMs + 400; patVoiceIsGrunt = true; playSfx('patricia-' + PAT_HURT_GRUNTS[2], .95); }
        S.zombieCombatState = 'phurt';
        S.zombieCombatStateStart = nowMs;
        S.enemyAttackPhase = 'hurt';
        S.zombieCombatNextDecision = Infinity;
        S.zombieCombatAttackType = 'none';
    }
    function startPatStun(nowMs) {
        S.chainStunHits = 0; patSpark = null; patSparkShards = null;
        patHurtMs = PAT_STUN_MS; S.patStunning = true; S.patLastStunAt = nowMs;   // V9.99c: record stun time for cooldown
        // V10.62: per Scarlett - stun must always use the original hurt reaction (hurtm), never the
        // random hurtm2 pick. hurtm2's raised-fist ending looks like she's ready to attack, not stunned.
        // "I think her hurt reaction should be what's used for stunned, like it was before."
        patHurtLvl = 'medium';
        patHurtPack = patAtlas.hurtm;
        patHurtSeqActive = PAT_HURT_SEQ;
        if (nowMs >= patVoiceUntil) { patVoiceUntil = nowMs + 400; patVoiceIsGrunt = true; playSfx('patricia-' + PAT_HURT_GRUNTS[2], .95); }
        S.zombieCombatState = 'phurt';
        S.zombieCombatStateStart = nowMs;
        S.enemyAttackPhase = 'hurt';
        S.zombieCombatNextDecision = Infinity;
        S.zombieCombatAttackType = 'none';
        S.zombieCombatAttackHit = true;
        S.comboCount = Math.max(0, S.comboCount - 1); S.attackCooldownUntil = 0;   // V9.82: refund one punch, not the whole combo (Patricia only - Chain Goth's refund was removed in V9.93, see startChainStun)
        queueRingTutorial('stun');
    }
    function patStartStage2(nowMs) {   // V9.36: the fight pauses, the camera pushes in on her, she reacts and warns him; then she goes straight into lightning
        patStage = 2; S.patCheckpoint = true; patStep = 0; patCounter = false;
        // V9.81: the hit that triggers this can land with her almost on top of Olly - step her back first so the
        // two of them aren't visibly overlapping through the whole knees/speech beat (reads as a knockback, which fits the hit anyway).
        {
            const dir = S.zombieCombatX >= S.player.x ? 1 : -1;
            S.zombieCombatX = Math.max(170, Math.min(COMBAT_W - 170, S.player.x + dir * 300));
        }
        // V9.83: facing is decided once, right here, instead of being recomputed every frame during the
        // locked 'stage2' state (see updatePatriciaAI) - she should be facing back toward Olly after
        // stepping away from him above.
        patFace = S.player.x < S.zombieCombatX ? 'left' : 'right';
        S.zombieCombatState = 'stage2'; S.zombieCombatStateStart = nowMs; S.enemyAttackPhase = 'hurt';
        S.zombieCombatNextDecision = Infinity; S.zombieCombatAttackType = 'none'; patStage2At = nowMs;
        patVoiceUntil = 0; patStage2Spoke = false;
        ui.combatStatus.textContent = 'HALF HEALTH!';
        try { ui.enemyHp.style.background = 'linear-gradient(90deg,#8e1230,#ff3d6e)'; ui.enemyHp.parentElement.classList.add('pat-enraged'); } catch (e) {}
    }
    function triggerPatriciaDefeat(nowMs) {
        if (!isPatriciaFight() || S.zombieDeathStarted) return;
        S.zombieDeathStarted = true;
        S.zombieCombatState = 'death';
        S.zombieCombatStateStart = nowMs;
        S.enemyAttackPhase = 'death';
        S.zombieCombatNextDecision = Infinity;
        S.zombieDeathEndAt = nowMs + PAT_DEFEAT_HOLD_MS;
        ui.combatStatus.textContent = 'Patricia is down.';
        S.patReward = { phase: 'cutscene' };
        held.up = held.down = held.left = held.right = false;
        if (patVid && patVid.v.error) patVid.failed = true;
        if (patVid && !patVid.failed) {   // the cutscene is (almost always) already loaded: straight in
            patVid.ov.style.opacity = '1'; patVid.ov.style.pointerEvents = 'auto'; patVid.skip.style.display = 'block';
            patVid.started = true;   // V11.89: must come before play(), because the video refuses to run until this is set
            try { patVid.v.currentTime = 0; } catch (e) {}
            patVid.v.muted = false; patVid.v.volume = 1;
            // V9.99c: boost cutscene volume via Web Audio gain (the video file was too quiet on its own). 22 Dec: V11.79 evened every cutscene out to -18 LUFS, so the boost is now 1.0 (it was 2.0, which made this one video 6 dB louder than all the others).
            try { const ac = new (window.AudioContext || window.webkitAudioContext)(); const src = ac.createMediaElementSource(patVid.v); const gain = ac.createGain(); gain.gain.value = 1.0; src.connect(gain); gain.connect(ac.destination); patVid._ac = ac; } catch (e) {}
            patVid.v.play().catch(() => { patVid.v.muted = true; patVid.v.play().catch(() => {}); });
            setTimeout(() => { if (patVid && patVid.started && !patVid.done && patVid.v.currentTime < .05) patCutsceneDone(); }, 3000);   // it never started: carry on rather than sit on black
            playMusic('', 120);   // the video carries the boss music itself
        } else setTimeout(patCutsceneDone, 600);   // no cutscene file yet: skip it
    }

    function updatePatriciaAI(dt, nowMs) {
        if (!isPatriciaFight() || S.playerDeathTriggered)
            return;
        const st = S.zombieCombatState;
        const elapsed = nowMs - S.zombieCombatStateStart;
        const toward = patSide();
        updatePatSpark(dt, nowMs);

        if (st === 'intro') {
            if (!S.zombieIntroActive) {
                S.zombieCombatState = 'chase';
                S.zombieCombatStateStart = nowMs;
                S.zombieCombatNextDecision = nowMs + 700;
                S.enemyAttackPhase = null;
                ui.combatStatus.textContent = 'FIGHT! Make it count.';
            }
            return;
        }
        if (st === 'death') {
            // V9.42: the fight no longer ends here: cutscene -> chest -> rewards -> level complete (see patCutsceneDone / patChestInteract)
            return;
        }
        if (st === 'phurt') {
            if (elapsed >= patHurtMs) { S.patStunning = false; patToRecover(nowMs, 380); }
            return;
        }
        if (st === 'stage2') {
            // V9.83: 'stage2' is one of the locked-facing states (drawPatriciaCombat only reads patFace,
            // never recomputes it, while locked) specifically so she can't flip mid-cutscene - but this
            // line kept reassigning the underlying variable every frame anyway, live off Olly's position,
            // which defeated that lock the moment he took even one step during the kneel/speak/stand beat.
            // Facing for this state is decided once, when patStartStage2() steps her back into place.
            if (!patStage2Spoke && elapsed >= PAT_STAGE2_SPEAK_AT) { patStage2Spoke = true; patVoiceIsGrunt = true; patSay('pay-for-that', { gap: 0 }); S.patSpeech = { text: 'You\'ll pay for that.', start: nowMs, until: nowMs + 1900, side: 1 }; }   // V10.99: speech bubble for the half-health line, same style as the intro bubble, beside her   // V9.80: she says it as she's down on her knees
            if (S.patSpeech?.side && nowMs > S.patSpeech.until) S.patSpeech = null;
            if (elapsed >= PAT_STAGE2_MS) { S.patSpeech = null; patBeginAttack('lightning', nowMs); }   // then she rises and the fight resumes (lightning)
            return;
        }
        { const air = S.jumping || S.jumpOffset < -20; if (air && !patWasAir) patNote(patJumpLog, nowMs); patWasAir = air; }
        // Half health (fallback if the hit path missed it): she snaps into stage 2 as soon as she is between moves.
        if (patStage === 1 && S.combatHp <= PAT_STAGE2_HP && S.combatHp > 0 && (st === 'chase' || st === 'recover' || st === 'ready')) { patStartStage2(nowMs); return; }

        if (st === 'chase' || st === 'recover' || st === 'ready') {
            // V9.34: she only ever walks TOWARD Olly (no walking backwards), and only plays the walk while she is really moving (no gliding in the idle pose).
            const gap = Math.abs(S.player.x - S.zombieCombatX);
            if (patPlayingRecover()) {
                // V11.89: no walking while a recovery clip plays, or she would slide across the floor
            } else if (gap > PAT_STAND_OFF) {
                const step = Math.min(gap - PAT_STAND_OFF, PAT_CHASE_SPEED * (patStage === 2 ? 1.15 : 1) * dt);
                if (step > .3) {
                    S.zombieCombatX += toward * step;
                    S.zombieCombatX = Math.max(170, Math.min(COMBAT_W - 170, S.zombieCombatX));
                    S.zombieCombatWalkIndex += dt * 1000;
                    patMoveUntil = nowMs + 140;
                }
            } else if (st === 'chase') {
                // V9.82: she used to go fully still the moment she reached standoff range, which left her a sitting target
                // while waiting on the next decision ("she should really constantly be moving"). Give her a slow weave
                // within the standoff band instead - still walk-animated, never a true stop.
                const weave = Math.sin(nowMs / 480 + S.zombieCombatX) * 46 * (patStage === 2 ? 1.2 : 1);
                const weaveTarget = S.player.x - toward * (PAT_STAND_OFF - 30) + weave;
                const wd = weaveTarget - S.zombieCombatX;
                if (Math.abs(wd) > 4) {
                    S.zombieCombatX += Math.sign(wd) * Math.min(Math.abs(wd), PAT_CHASE_SPEED * .35 * dt);
                    S.zombieCombatX = Math.max(170, Math.min(COMBAT_W - 170, S.zombieCombatX));
                    S.zombieCombatWalkIndex += dt * 1000;
                    patMoveUntil = nowMs + 140;
                }
            }
            patMoving = nowMs < patMoveUntil;
            if (st === 'recover' && elapsed >= S.zombieRecoveryDuration) {
                S.zombieCombatState = 'chase'; S.zombieCombatStateStart = nowMs;
                S.zombieCombatNextDecision = nowMs + (patStage === 2 ? 260 : 520) + Math.random() * 380;
                S.enemyAttackPhase = null;
            } else if (patCounter && elapsed > 200 && gap < PAT_STAND_OFF + 110) {
                patCounter = false; patPunchLog = []; patChooseAttack(nowMs, 'jab');   // he spammed punches: she answers at once
            } else if (st === 'chase' && nowMs >= S.zombieCombatNextDecision && (gap < PAT_STAND_OFF + 80 || nowMs > S.zombieCombatNextDecision + 900)) {   // V9.82: forced decision window shortened (was 1400) so she never stands idle for long
                patChooseAttack(nowMs);
            }
            return;
        }

        if (st === 'lunge') {
            const strikeAt = PAT_LUNGE_WINDUP_MS;
            if (elapsed >= strikeAt && !S.zombieCombatAttackHit && elapsed >= strikeAt + PAT_LUNGE_HIT_AT_MS) {
                S.zombieCombatAttackHit = true;
                playSfx('chain-impact', .9, 1.1);
                S.enemyAttackPhase = 'active';
                patDamage(PAT_LUNGE_DAMAGE, PAT_LUNGE_RANGE, PAT_LUNGE_PUSH, 'SWORD LUNGE', nowMs, true, false, patFace);   // V10.76: jumping no longer dodges it - only being outside the red ring (or a dodge roll)
            }
            if (elapsed < strikeAt && Math.abs(S.player.x - S.zombieCombatX) > 620) { patToRecover(nowMs, 250); return; }   // V9.39: Olly is nowhere near: she gives up the lunge
            // V9.36: she keeps her eyes on Olly (and sidles closer) until just before the thrust, then lunges at where he IS
            if (elapsed < strikeAt - 260) {
                patFace = S.player.x < S.zombieCombatX ? 'left' : 'right';
                const g = Math.abs(S.player.x - S.zombieCombatX);
                if (g > 230) S.zombieCombatX += (patFace === 'left' ? -1 : 1) * Math.min(g - 230, 70 * dt);
            }
            if (elapsed >= strikeAt && elapsed < strikeAt + 300) {
                // V10.7: this was closing the gap toward a fixed 150px standoff using patFace, which was
                // frozen up to 550ms earlier (the "eyes on Olly" phase above stops at strikeAt-260). If Olly
                // stood still near the middle, this could shove zombieCombatX PAST his actual x - which flips
                // the sign of applyZombieDamage's directional "behind" check and reads as Olly having dodged
                // behind her, even though he never moved. Clamping the move to stop at player.x (with a small
                // safety margin) keeps her from ever lunging past him.
                const d = patFace === 'left' ? -1 : 1, g = (S.player.x - S.zombieCombatX) * d;
                if (g > 150) {
                    const move = d * Math.min(g - 150, 700 * dt);
                    let nx = S.zombieCombatX + move;
                    nx = d > 0 ? Math.min(nx, S.player.x - 40) : Math.max(nx, S.player.x + 40);
                    S.zombieCombatX = Math.max(170, Math.min(COMBAT_W - 170, nx));
                }
            }
            if (elapsed >= strikeAt + PAT_LUNGE_STRIKE_FRAMES * PAT_LUNGE_FRAME_MS + 120) patRecoverWith(nowMs, 'srecover');   // V11.89: was 650ms
            return;
        }
        if (st === 'jab') {
            // V10.76: per Scarlett - she no longer gives up the spray because Olly is far away. It crosses the whole arena, so she fires anyway.
            if (elapsed < PAT_JAB_WINDUP_MS - 150) {   // she tracks him through the wind-up
                patFace = S.player.x < S.zombieCombatX ? 'left' : 'right';
                const g = Math.abs(S.player.x - S.zombieCombatX);
                // V10.99: she keeps a proper standoff (about 280px) so Olly stands IN the spray, not under the umbrella: closer than that she backs off, further she closes in
                const want = PAT_JAB_TIP_REACH + PAT_JAB_STANDOFF_PAST_TIP;   // V11.43: derived from the spray geometry (see PAT_JAB_TIP_REACH), not a guess
                if (g > want + 60) S.zombieCombatX += (patFace === 'left' ? -1 : 1) * Math.min(g - want, 120 * dt);
                else if (g < want - 40) S.zombieCombatX -= (patFace === 'left' ? -1 : 1) * Math.min(want - g, 320 * dt);   // Olly stepped in: she steps BACK, quickly, to keep him in the spray's path
                S.zombieCombatX = Math.max(170, Math.min(COMBAT_W - 170, S.zombieCombatX));
            } else if (elapsed < PAT_JAB_WINDUP_MS) {
                // V10.58: per Scarlett - in the last stretch before she fires, lean in noticeably closer
                // (mirrors 'lunge's own late-windup close-in) so she visibly reaches toward Olly instead of
                // firing from a standstill - same tracking, just a tighter final standoff.
                patFace = S.player.x < S.zombieCombatX ? 'left' : 'right';
                const g = Math.abs(S.player.x - S.zombieCombatX);
                const wantL = PAT_JAB_TIP_REACH + PAT_JAB_STANDOFF_PAST_TIP;   // V11.43: same standoff as above, and she also keeps stepping back in the final stretch
                if (g > wantL + 60) S.zombieCombatX += (patFace === 'left' ? -1 : 1) * Math.min(g - wantL, 160 * dt);
                else if (g < wantL - 40) S.zombieCombatX -= (patFace === 'left' ? -1 : 1) * Math.min(wantL - g, 320 * dt);
                S.zombieCombatX = Math.max(170, Math.min(COMBAT_W - 170, S.zombieCombatX));
            }
            if (patJabChargeSoundAt < S.zombieCombatStateStart) { patJabChargeSoundAt = S.zombieCombatStateStart; playMagicZap('charge', .8); }   // V9.81: rising charge-up zap so the attack is audible from the first instant of the windup
            const t = elapsed - PAT_JAB_WINDUP_MS;
            if (t >= 0 && patHitsDone < 1 && t >= PAT_JAB_HIT_IDX * PAT_JAB_FRAME_MS) {
                patHitsDone++;
                S.enemyAttackPhase = 'active';
                // V10.62: per Scarlett - "I'm not a fan of the sound effect; let's find a different one."
                // Replaced the old chain-impact-spin + playMagicZap('launch') combo (a harsh metallic
                // zap + electric buzz) with a softer spray hiss — reads as a magical gust/stream
                // instead of a sharp electric shock.
                playSprayHiss(.9);
                const dir = patFace === 'left' ? -1 : 1;
                // V10.16: per Scarlett's redesign - the purple stream flies dead level at chest height
                // instead of skipping off the floor, so CROUCH ducks it (not jump): stand in its path and it
                // hits, crouch and it sails clean overhead while you close the distance and punish her for it.
                // V10.57: it's now a sustained stream (see PAT_STREAM_* above), not a one-shot spray - active
                // for as long as she's still visibly holding the strike pose (the same window patToRecover
                // below already uses to know when she's done).
                // V10.58: per Scarlett, that hold was still "too short" to register and the beam's near
                // edge (the umbrella tip) sat well past where her windup-tracking actually leaves Olly - so
                // the stream never covered the space between her and him at all. Both fixed below:
                // PAT_JAB_HOLD_MS pushes the hold way out, and makePatSpray (next) now spans from near her
                // torso all the way out, not from the tip outward.
                const streamDurationMs = (PAT_JAB_STRIKE_FRAMES * PAT_JAB_FRAME_MS + PAT_JAB_HOLD_MS) - (PAT_JAB_HIT_IDX * PAT_JAB_FRAME_MS);
                patSpark = makePatSpray(S.zombieCombatX, dir, nowMs, streamDurationMs);
            }
            if (t >= PAT_JAB_STRIKE_FRAMES * PAT_JAB_FRAME_MS + PAT_JAB_HOLD_MS) patToRecover(nowMs, 650);
            return;
        }
        if (st === 'smoke') {
            if (elapsed < PAT_SMOKE_REAPPEAR_AT_MS) patVanishX = patBehindX();   // V9.36: she follows Olly's LIVE position while she is gone
            if (elapsed >= PAT_SMOKE_REAPPEAR_AT_MS && !S.zombieCombatAttackHit) {
                // she steps out of the smoke on the other side of Olly and turns on him
                S.zombieCombatAttackHit = true;
                S.zombieCombatX = patBehindX();
                patFace = S.player.x < S.zombieCombatX ? 'left' : 'right';
                S.zombieCombatState = 'vstrike';
                S.zombieCombatStateStart = nowMs;
                S.zombieCombatAttackHit = false;
                S.enemyAttackPhase = 'windup';
                // (no chain noises for Patricia)
                ui.combatStatus.textContent = 'Behind you! DODGE or JUMP!';
                patGrunt();
            }
            return;
        }
        if (st === 'vstrike') {
            const strikeAt = PAT_VSTRIKE_APPEAR_MS;
            // V9.99: she tracks Olly after reappearing — keeps facing + sliding toward him until 120ms before the swing
            if (elapsed < strikeAt - 120) {
                patFace = S.player.x < S.zombieCombatX ? 'left' : 'right';
                const g = Math.abs(S.player.x - S.zombieCombatX);
                // V10.59: threshold matched to patBehindX's own measured ideal (450px, where the blade's
                // last third lands on Olly) instead of the old 200px "get as close as possible" value -
                // if Olly drifts further than that before the swing she still leans in a bit, but no
                // longer all the way down to right on top of him.
                if (g > 430) S.zombieCombatX += (patFace === 'left' ? -1 : 1) * Math.min(g - 430, 100 * dt);
            }
            if (!S.zombieCombatAttackHit && elapsed >= strikeAt + PAT_LUNGE_HIT_AT_MS) {
                S.zombieCombatAttackHit = true;
                playSfx('chain-impact', .95, 1.0);
                S.enemyAttackPhase = 'active';
                patDamage(PAT_VSTRIKE_DAMAGE, PAT_LUNGE_RANGE, PAT_LUNGE_PUSH + 6, 'VANISH STRIKE', nowMs, true, false, patFace);   // V10.76: per Scarlett - jumping on the spot or into her no longer dodges it; you have to be outside the red ring
            }
            if (elapsed >= strikeAt + PAT_LUNGE_STRIKE_FRAMES * PAT_LUNGE_FRAME_MS + 120) patRecoverWith(nowMs, 'srecover');   // V11.89: was 700ms
            return;
        }
        if (st === 'lightning') {
            const strikeAt = PAT_LIGHT_WINDUP_MS;
            if (!S.zombieCombatAttackHit) { S.zombieCombatAttackHit = true; patHitsDone = 1; playThunder(1); }   // the slam-down sound still fires once, right as the zone goes live
            // V9.84: the zone is live from the slam to the end of the settle, and it's a real floor hazard the whole time -
            // continuous damage-per-second that scales with distance from her (worst right at her feet, down to a still-
            // noticeable minimum at the ring's rim, 0 the instant you're actually outside it), and 3 full seconds of
            // continuous standing in it stuns you for a beat with a damage spike. Jumping only buys immunity for the
            // instant you're actually off the ground; land back in the zone and it picks up right where it left off
            // (it used to zero out the moment you jumped, even for a hop that barely left the floor, so "just keep
            // hopping" made the whole attack a non-threat).
            if (elapsed >= strikeAt && elapsed < strikeAt + PAT_LIGHT_LOOP_MS) {   // V11.43: damage stops when the bolts do (the reversed wind-up settle has none on screen)
                const airborne = S.jumping || S.jumpOffset < -20;
                const dist = Math.abs(S.player.x - S.zombieCombatX);
                const inZone = dist <= PAT_LIGHT_RANGE;
                if (inZone && !airborne && !(S.player.invuln > nowMs)) {
                    patLightStandMs += dt * 1000;
                    const closeness = 1 - Math.min(1, dist / PAT_LIGHT_RANGE);   // 1 = right on top of her, 0 = the ring's rim
                    const dps = PAT_LIGHT_DPS_MIN + (PAT_LIGHT_DPS_MAX - PAT_LIGHT_DPS_MIN) * closeness;
                    patLightDmgAccum += dps * dt;
                    const whole = Math.floor(patLightDmgAccum);
                    if (whole > 0) { patLightDmgAccum -= whole; patDamage(whole, 1e5, 0, 'LIGHTNING ZONE', nowMs, true, true); }
                    if (patLightStandMs >= PAT_LIGHT_STUN_AT_MS) {
                        patLightStandMs = 0;
                        S.playerStunUntil = nowMs + PAT_LIGHT_STUN_MS;
                        patDamage(PAT_LIGHT_STUN_DAMAGE, 1e5, 60, 'LIGHTNING STUN', nowMs, true, true);
                    }
                } else {
                    patLightDmgAccum = 0;   // off the floor or out of range: no partial carry-over into the next tick
                }
            } else {
                patLightStandMs = 0; patLightDmgAccum = 0;   // zone's gone: start clean next time
            }
            if (elapsed >= strikeAt + PAT_LIGHT_LOOP_MS + PAT_LIGHT_SETTLE_MS) patRecoverWith(nowMs, 'lrecover');   // V11.89: was 700ms
            return;
        }
        // anything unexpected: carry on
        patToRecover(nowMs, 500);
    }

    // V9.93: old glitchy idle atlas deleted per Scarlett — she always uses the clean jab frame 0 as her standing pose now
    function patStand() { return { pack: patAtlas.jab, index: 0, flipArt: false }; }
    let patSpark = null;
    let patRecoverClip = null;   // V11.89: { at, pack } - which recovery clip goes with the 'recover' state that started at 'at'
    const patPlayingRecover = () => S.zombieCombatState === 'recover' && patRecoverClip?.at === S.zombieCombatStateStart;
    function patRecoverWith(nowMs, pack) { patToRecover(nowMs, PAT_RECOVER_CLIP_MS); patRecoverClip = { at: nowMs, pack }; }
    let patJabChargeSoundAt = -1e9;   // V9.81: one-shot charge-up zap so you can HEAR the orb attack coming, not just see it
    let patLastDraw = null, patXfade = null, patHurtMs = 500, patHurtLvl = 'medium', patHurtSeg = 0, patHurtLast = -1, patVid = null;   // V9.99c: patLastStunAt tracks cooldown
    let patHurtPack = null, patHurtSeqActive = PAT_HURT_SEQ;   // V10.60: which of her two hurt-reaction clips (and matching frame sequence) the current hurt pose is playing - picked in patBeginHurt
    // V9.54: no more freezing. While she stands still (waiting, recovering, between moves) she breathes and sways, and EVERY hit gives her a visible flinch (even during a strike's strike-frames, when no hurt clip plays).
    let patHitKickAt = -1e9, patLastWalkIdx = -1, patWalkMovedAt = -1e9;
    let patNudgeDyLast = 0, patNudgeFadeStart = 0;   // V10.63: smooth fade-out when a nudged attack state (lunge/vstrike/jab) ends
    let patNudgeInStart = 0, patStepDx = 0, patStepAt = -1e9, patStepMs = 1;   // V10.76: drop easing + the sideways step (drawn offset that shrinks to 0)
    let patNudgeNow = 0;   // V10.99: how far she is lowered right now
    let patTransSmokeAt = -1e9;   // V10.76: when the last transition smoke puff started
    let patLightStandMs = 0, patLightDmgAccum = 0;   // V9.84: lightning floor-hazard DOT/stun tracking (fractional per-frame damage accrues in patLightDmgAccum and is applied in whole points, so the HP readout stays a clean integer)
    // her hurt clip starts ~15% smaller than the rest of it (the clip's camera pushes in), so its first frames are drawn bigger and ease down to the normal size
    // V9.36: every frame carries a "next" frame and how far we are towards it (frac), so the drawing can cross-fade: no more "bitty" steps.
    function patSeqFrame(q, el) {   // V9.80: step through [index, ms] poses, each cross-fading into the next over its last 55%; the final pose is held
        let t = el;
        for (let k = 0; k < q.length; k++) {
            if (t < q[k][1] || k === q.length - 1) {
                const last = k === q.length - 1, u = last ? 0 : Math.max(0, (t / q[k][1] - .45) / .55);
                const isAlt = patHurtPack === patAtlas.hurtm2;   // V10.61: hurtm2 clip was filmed facing the other way - flip it so she faces the same direction as hurtm
                return { pack: patHurtPack || patAtlas.hurtm, index: q[k][0], next: last ? q[k][0] : q[k + 1][0], frac: u * u * (3 - 2 * u), flipArt: isAlt, dySrc: 0 };
            }
            t -= q[k][1];
        }
    }
    function getPatriciaFrame(nowMs) {
        const st = S.zombieCombatState;
        const elapsed = Math.max(0, nowMs - S.zombieCombatStateStart);
        const mk = (pack, t, n, loop, base = 0, flipArt = false) => {
            t = Math.max(0, t);
            let i = Math.floor(t), fr = t - i;
            if (loop) i %= n;
            else if (i >= n - 1) { i = n - 1; fr = 0; }
            const nx = loop ? (i + 1) % n : Math.min(n - 1, i + 1);
            return { pack, index: base + i, next: base + nx, frac: fr, flipArt };
        };
        // V10.24: a hard loop (mk's `i %= n`) snaps from the last frame straight back to the first -
        // fine for a walk cycle (the frames are built to join up), but her intro clip was shot as one
        // continuous take, so the last frame and first frame don't match and the snap-back reads as a
        // stutter/stagnant restart rather than a loop. Playing it forward then back (true ping-pong,
        // reflecting smoothly at both ends - see the mirrored index/frac math below) turns it into
        // one continuous, fluid motion with no cut at all.
        const mkPingPong = (pack, t, n, base = 0, flipArt = false) => {
            t = Math.max(0, t);
            if (n <= 1) return { pack, index: base, next: base, frac: 0, flipArt };
            const period = 2 * (n - 1);
            const tt = t % period;
            const rising = tt <= n - 1;
            const s = rising ? tt : period - tt;
            let index, next, frac;
            if (rising) {
                index = Math.floor(s);
                if (index >= n - 1) { index = n - 1; next = n - 1; frac = 0; }
                else { frac = s - index; next = index + 1; }
            } else {
                index = Math.ceil(s);
                if (index <= 0) { index = 0; next = 0; frac = 0; }
                else { frac = index - s; next = index - 1; }
            }
            return { pack, index: base + index, next: base + next, frac, flipArt };
        };
        // V9.44: she used to switch to the idle clip whenever she wasn't actively taking a step, but idle is a different
        // pose/orientation to walk and swapping to it mid-fight made her visibly snap to face the wrong way, which threw combat off.
        // She now always uses the walk cycle while chasing/recovering/readying - zombieCombatWalkIndex only advances while she's
        // actually stepping (see updatePatriciaAI), so standing still simply holds the last walk frame instead of cutting to idle.
        // V9.80: when she is not stepping she now stands in her clean side-on pose (the first frame of the umbrella jab clip), not a frozen mid-stride walk frame. The jab starts from that exact picture, so nothing snaps.
        const standReady = patAtlas.jab?.img?.complete && patAtlas.jab.img.naturalWidth > 0;
        if (patPlayingRecover() && patAtlas[patRecoverClip.pack]?.bmp) {   // V11.89: her way back to standing
            const pack = patAtlas[patRecoverClip.pack], n = pack.frames.length;
            return mk(pack, elapsed / PAT_RECOVER_CLIP_MS * n, n, false);
        }
        if (st === 'chase' || st === 'recover' || st === 'ready') {
            // V10.62: per Scarlett - "she seems to switch to an 'idle' pose where she sort of just
            // stands still, and it seems like she's waiting for something... if she's not walking
            // towards you she should be attacking." Removed the patStand() fallback that showed jab
            // frame 0 (raised fist 'ready' stance) whenever she wasn't actively stepping — she now
            // always shows the walk cycle, holding the last walk frame when still (which only happens
            // very briefly between recovery and her next move anyway, since the weave AI in chase
            // keeps her moving most of the time).
            return mk(patAtlas.walk, Math.max(0, S.zombieCombatWalkIndex) / PAT_WALK_FRAME_MS, patAtlas.walk.frames.length, true, 0, true);
        }
        if (st === 'intro') {   // V9.80: her new green-screen intro clip (she stands, hair/dress sway, raises a clawed hand)
            // V10.60: per Scarlett - "right now the same clip is used for her intro and her 3-2-1
            // fight, I think we should change that." While she's talking before the fight
            // (zombieIntroActive false - see beginBossPrefight/patSpeech) this now plays her new
            // dialogue-only clip; once the 3-2-1 countdown itself starts (startPrefightCountdown
            // sets zombieIntroActive true) she switches to the re-keyed 3-2-1 clip. Same hard-cut
            // treatment as before (see the patXfade exclusion below) - these are two different
            // clips, not frames of one continuous animation, so no cross-fade between them either.
            const introPack = S.zombieIntroActive ? patAtlas.intro : (patAtlas.dialogue || patAtlas.intro);
            if (introPack?.img?.complete && introPack.img.naturalWidth) return mkPingPong(introPack, (nowMs - S.zombieCombatStateStart) / PAT_INTRO_FRAME_MS, introPack.frames.length);
            // V9.90: it hadn't finished loading yet, so we're on the idle fallback above - keep pushing the clip's
            // own start time forward while that's true, so the instant it IS ready we begin at frame 0, not
            // wherever real elapsed time would have put us. Without this, a slow load (most likely right after
            // a page reload from Save/Load, before the preload has had time to run) meant she'd suddenly cut
            // from idle into the MIDDLE of the intro clip - the "disappear and reappear" during her intro.
            S.zombieCombatStateStart = nowMs;
            return patStand();
        }
        if (st === 'lunge' || st === 'vstrike') {
            const wind = st === 'lunge' ? PAT_LUNGE_WINDUP_MS : PAT_VSTRIKE_APPEAR_MS;
            if (elapsed < wind) {
                const from = st === 'lunge' ? 18 : 21;   // V9.82: frames 0-17 of the clip are a front-on, camera-facing stance (fine as her default idle, but jarring mid-fight - "why is she suddenly standing and facing the camera instead of facing Ollie?"). Starting at 18, where she's already turned into the windup, drops that flash entirely; the vanish strike appears already crouched, so it only plays the second half of the wind-up.
                if (st === 'lunge') {
                    // V10.7: real fix for the blur Scarlett kept reporting ("the same animation ... is blurry and slow").
                    // The old code spread p = elapsed/wind linearly across the FULL 1500ms windup no matter how many
                    // real frames there were, so the 19 frames here (18->37) were stretched to ~1.64x their natural
                    // speed and were ALWAYS mid-blend between two frames - constant ghosting, not an occasional blur.
                    // Jab's windup (23 frames / 1000ms) is close enough to its natural speed that this never showed.
                    // Fix: play these frames at their own natural cadence (PAT_LUNGE_FRAME_MS/frame), then hold the
                    // final pose crisply (frac=0, via mk()'s own clamp) for whatever's left of the 1500ms window,
                    // instead of smearing them across the whole thing.
                    const span = PAT_LUNGE_WINDUP_FRAMES - from;   // 19
                    const t = Math.min(elapsed, span * PAT_LUNGE_FRAME_MS) / PAT_LUNGE_FRAME_MS;
                    return mk(patAtlas.lunge, from + t, PAT_LUNGE_WINDUP_FRAMES, false);
                }
                const p = Math.min(.999, elapsed / wind);
                return mk(patAtlas.lunge, from + p * (PAT_LUNGE_WINDUP_FRAMES - from), PAT_LUNGE_WINDUP_FRAMES, false);
            }
            return mk(patAtlas.lunge, (elapsed - wind) / PAT_LUNGE_FRAME_MS, PAT_LUNGE_STRIKE_FRAMES, false, PAT_LUNGE_WINDUP_FRAMES);
        }
        if (st === 'jab') {
            if (elapsed < PAT_JAB_WINDUP_MS) return mk(patAtlas.jab, Math.min(.999, elapsed / PAT_JAB_WINDUP_MS) * (PAT_JAB_WINDUP_FRAMES - 1), PAT_JAB_WINDUP_FRAMES, false);
            return mk(patAtlas.jab, (elapsed - PAT_JAB_WINDUP_MS) / PAT_JAB_FRAME_MS, PAT_JAB_STRIKE_FRAMES, false, PAT_JAB_WINDUP_FRAMES);
        }
        if (st === 'smoke') {
            // V9.45: only the clean parts of the smoke clip are used. Pictures 0-6 = smoke gathers at her feet (she fades out over the last of them),
            // then pictures 16-20 = the empty purple plume dying away. The pictures in between had cut-off (square) and missing smoke.
            if (elapsed < PAT_SMOKE_GONE_AT_MS) return { pack: patAtlas.smoke, index: Math.min(6, Math.floor(elapsed / 80)), flipArt: false, alpha: Math.min(1, (PAT_SMOKE_GONE_AT_MS - elapsed) / 220) };
            const k = Math.floor((elapsed - PAT_SMOKE_GONE_AT_MS) / 90);
            if (k <= 4) return { pack: patAtlas.smoke, index: 16 + k, flipArt: false, alpha: k === 4 ? .6 : 1 };
            return { pack: patAtlas.smoke, index: 20, flipArt: false, hide: true };
        }
        if (st === 'lightning') {
            if (elapsed < PAT_LIGHT_WINDUP_MS)
                return mk(patAtlas.lightning, elapsed / PAT_LIGHT_WINDUP_MS * PAT_LIGHT_WINDUP_FRAMES, PAT_LIGHT_WINDUP_FRAMES, false);
            const t = elapsed - PAT_LIGHT_WINDUP_MS;
            // V10.77: per Scarlett - "jumpy, as though there are missing frames". There were: the atlas only kept every 2nd
            // frame of the clip (12 a second), the loop then raced through those at 75ms each with no blending, and at the
            // end she snapped back to a sword-raised pose and played the wind-up backwards. The atlas now keeps EVERY frame
            // from the slam onwards (pictures 14-46 = video frames 28-60), they play at the video's own speed (42ms) with
            // blending, and at the end she dissolves smoothly back into her standing pose instead of rewinding.
            if (t < PAT_LIGHT_LOOP_MS) {
                if (t < PAT_LIGHT_SLAM_MS) return mk(patAtlas.lightning, t / PAT_LIGHT_SLAM_MS * 4, 5, false, PAT_LIGHT_WINDUP_FRAMES);   // the slam: pictures 14-17, blending into 18
                // V10.78: per Scarlett's theory - the clip has no real loop, and the very first version (Nov 13) never actually
                // looped either: its 900ms "loop" ended before the ping-pong could turn round, so it was one smooth forward play
                // of the discharge. Later versions lengthened it to 1.5s, so she visibly REWOUND (bolts shrinking back, her
                // drifting) before going forwards again - the glitchy jump. Now: one forward pass through every discharge
                // picture, paced to fill exactly the time the attack lasts (about 47ms each, close to the video's own 42ms).
                // V10.99: per Scarlett - "the loop needs to be there, it just needs to be made smoother". Pictures 18-29 are the steady
                // discharge (her pinned in the same pose, bolts crackling, no drift), and they are consecutive video frames, so bouncing
                // forwards and backwards through just those turns round without a visible jump. That runs for the middle of the attack;
                // then pictures 30-46 (she lifts out of it) play once at the end, and she dissolves into standing.
                const first = PAT_LIGHT_WINDUP_FRAMES + 4, loopN = 12, endFrames = patAtlas.lightning.frames.length - (first + loopN);
                const endMs = endFrames * PAT_LIGHT_PIC_MS, tt = t - PAT_LIGHT_SLAM_MS;
                if (tt < PAT_LIGHT_PP_MS) return mkPingPong(patAtlas.lightning, tt / 24, loopN, first);   // V11.77: 24ms a picture, 33 pictures: ends on picture 29
                if (tt < PAT_LIGHT_PP_MS + endMs) return mk(patAtlas.lightning, (tt - PAT_LIGHT_PP_MS) / PAT_LIGHT_PIC_MS, endFrames, false, first + loopN);   // lift-off: pictures 30-46
                // V11.43: the way back down: pictures 46 -> 14 in reverse, so she lands exactly where the slam started
                const last = patAtlas.lightning.frames.length - 1, rp = (tt - PAT_LIGHT_PP_MS - endMs) / PAT_LIGHT_REV_PIC_MS, ri = Math.min(last - PAT_LIGHT_WINDUP_FRAMES, Math.floor(rp));
                return { pack: patAtlas.lightning, index: last - ri, next: Math.max(PAT_LIGHT_WINDUP_FRAMES, last - ri - 1), frac: ri >= last - PAT_LIGHT_WINDUP_FRAMES ? 0 : rp - ri, flipArt: false };
            }
            if (t < PAT_LIGHT_LOOP_MS + PAT_LIGHT_SETTLE_MS && patAtlas.lightning?.img?.complete) {   // V11.43: settle = the wind-up played backwards (pictures 13 -> 0): sword lowers, she is on the ground
                const sp = (t - PAT_LIGHT_LOOP_MS) / (PAT_LIGHT_SETTLE_MS / PAT_LIGHT_WINDUP_FRAMES), si = Math.min(PAT_LIGHT_WINDUP_FRAMES - 1, Math.floor(sp));
                return { pack: patAtlas.lightning, index: PAT_LIGHT_WINDUP_FRAMES - 1 - si, next: Math.max(0, PAT_LIGHT_WINDUP_FRAMES - 2 - si), frac: si >= PAT_LIGHT_WINDUP_FRAMES - 1 ? 0 : sp - si, flipArt: false };
            }
            return patStand();   // V10.77: settle - the clip-change dissolve (PAT_XFADE_LIGHT_MS) blends her from the lightning pose into standing
        }
        if (st === 'stage2' && elapsed >= PAT_STAGE2_RISE_AT && patAtlas.srise?.bmp) {   // V11.89: getting up from the half-health kneel
            const n = patAtlas.srise.frames.length;
            return mk(patAtlas.srise, (elapsed - PAT_STAGE2_RISE_AT) / PAT_RECOVER_CLIP_MS * n, n, false);
        }
        if (st === 'stage2' && patAtlas.stage2?.img?.complete && patAtlas.stage2.img.naturalWidth) {
            // V9.82: each real segment of the clip (impact, silent kneel, talking, standing) gets its own pace - see PAT_STAGE2_SEG.
            const n = patAtlas.stage2.frames.length;
            let t = elapsed, fIdx = 0;
            for (let i = 0; i < PAT_STAGE2_SEG.length - 1; i++) {
                const segFrames = PAT_STAGE2_SEG[i + 1].from - PAT_STAGE2_SEG[i].from, segMs = segFrames * PAT_STAGE2_SEG[i].ms;
                if (t < segMs || i === PAT_STAGE2_SEG.length - 2) { fIdx = PAT_STAGE2_SEG[i].from + t / PAT_STAGE2_SEG[i].ms; break; }
                t -= segMs;
            }
            return mk(patAtlas.stage2, Math.min(n - 1, fIdx), n, false);
        }
        if (st === 'phurt' || st === 'stage2') return patSeqFrame(patHurtSeqActive || PAT_HURT_SEQ, elapsed);
        if (st === 'death')
            return patStand();   // V9.41: no death animation — V9.93: uses jab frame 0 (old idle atlas deleted)
        return patStand();
    }

    // ---- V9.42: Patricia's fall -> death cutscene (preloaded) -> chest in the arena -> reward pop-up -> Level 1 complete ----
    // Cutscene file: assets/video/cutscene4/patricia-death.mp4 (the video carries the BossFight1 music; afterwards BossFight1 restarts 15 s in).
    // V9.85: one limited-use ability + one permanent passive, per Scarlett (not a pile of stacking collectibles).
    const PAT_REWARDS = [
        // V9.99f: real art instead of emoji, and hover text per Scarlett's wording (typos tidied up).
        { id: 'veil', img: 'assets/items/moth-eaten-veil.webp', name: 'Moth-Eaten Veil', desc: 'Hmm, some kind of protective item... seems eaten. Maybe you can still get some use out of it. Grants 10 seconds of immunity during combat when deployed (3 uses).', apply() { S.veilCharges = 3; } },
        { id: 'heavycd', img: 'assets/items/heavy-attack-reward.webp', name: 'Heavy Attack recharge -50%', desc: 'All that fighting\'s really improved your stamina. Heavy attack cooldown is now 30 seconds.', apply() { S.heavyCdMul = Math.min(S.heavyCdMul, .5); } },
    ];
    const PAT_CUTSCENE_FILES = ['assets/video/cutscene4/patricia-death.mp4', 'assets/video/cutscene4/patriciadeath.mp4', 'assets/video/cutscene4/PatriciaDeath.mp4', 'assets/video/cutscene4/patricia-death.mov'];
    function patDeathPrep() {
        if (patVid) return;
        const ov = document.createElement('div');
        ov.id = 'pat-death-overlay';
        ov.style.cssText = 'position:fixed;inset:0;z-index:10050;background:#000;opacity:0;pointer-events:none;transition:opacity .2s ease;display:flex;align-items:center;justify-content:center;';
        const v = document.createElement('video');
        v.playsInline = true; v.preload = 'auto'; v.controls = false;
        v.style.cssText = 'width:100%;height:100%;object-fit:contain;background:#000;';
        const skip = document.createElement('button');
        skip.type = 'button'; skip.textContent = 'SKIP ▸'; skip.style.display = 'none';
        skip.style.cssText += 'display:none;position:absolute;right:22px;bottom:22px;padding:8px 16px;border:1px solid rgba(255,255,255,.35);border-radius:10px;background:rgba(0,0,0,.55);color:#fff;font:700 13px Georgia,serif;cursor:pointer;opacity:.85;';
        ov.appendChild(v); ov.appendChild(skip); document.body.appendChild(ov);
        // V11.89: 'me' is THIS copy of the video. Every listener below checks it, so a copy left over from an earlier attempt (Try Again makes a new one each time) can never act on the current one.
        const me = patVid = { ov, v, skip, ready: false, failed: false, started: false, done: false };
        let i = 0;
        const next = () => { if (patVid !== me) return; if (i >= PAT_CUTSCENE_FILES.length) { me.failed = true; return; } v.src = PAT_CUTSCENE_FILES[i++] + '?v=11940'; v.load(); };
        v.addEventListener('error', next);
        v.addEventListener('canplaythrough', () => { me.ready = true; });
        v.addEventListener('loadeddata', () => { me.ready = true; });
        v.addEventListener('ended', () => { if (patVid === me) patCutsceneDone(); });
        skip.addEventListener('click', () => { if (patVid === me) patCutsceneDone(); });
        // V11.89: her defeat lines ("this isn't over") were heard over her opening lines after Try Again. The fight used to secretly PLAY this video on mute as it opened, then pause and un-mute it,
        // so any hiccup in that hand-over left it running out loud. Now it is only downloaded, stays silent until she is beaten (triggerPatriciaDefeat turns the sound on),
        // and if the browser ever starts it early it is stopped on the spot.
        v.muted = true; v.volume = 0;
        v.addEventListener('play', () => { if (!me.started || me.done) { v.muted = true; v.pause(); } });
        next();
    }
    function patDeathCleanup() {
        if (patVid) { try { patVid.v.pause(); patVid.v.removeAttribute('src'); patVid.v.load(); } catch (e) {} try { patVid._ac?.close(); } catch (e) {} patVid.ov.remove(); patVid = null; }
        const ro = document.getElementById('pat-reward-overlay'); if (ro) ro.remove();
        S.patReward = null;
    }
    function patCutsceneDone() {
        if (!S.patReward || S.patReward.phase !== 'cutscene') return;
        if (patVid) { patVid.done = true; try { patVid.v.pause(); } catch (e) {} patVid.ov.style.opacity = '0'; patVid.ov.style.pointerEvents = 'none'; patVid.skip.style.display = 'none'; }
        playMusicFrom('boss', 15, 400);   // the cutscene music carries on from where the video left it
        // V9.83: this picked a side from Olly's position against the ARENA's center, not from where
        // Patricia's body actually is - so depending only on which half of the arena he happened to be
        // standing in, the chest could just as easily land on the same side as her corpse as the other
        // side, which is the "wrong side again" regression. Put it on the side of Olly that's away from
        // where she fell (zombieCombatX stays put through the death + cutscene) instead.
        const dir = S.zombieCombatX >= S.player.x ? -1 : 1;   // V9.80: on the OTHER side of Olly
        // V9.93 made this a fixed centre-of-arena spot, since spawning relative to Olly was confusing -
        // but that meant it always landed at the exact same x regardless of where he actually was when
        // Patricia died, so whenever he happened to already be near the centre (common - a lot of the
        // fight gravitates there), the chest spawned right on top of him instead of somewhere to walk to.
        // V10.46: keep the fixed-centre default (still the clearest spot, per Scarlett) but push it off
        // to whichever side has more room if Olly's currently standing too close to it.
        const CHEST_MIN_DIST = 260, chestMinX = 140, chestMaxX = COMBAT_W - 140;
        let chestX = COMBAT_W / 2;
        if (Math.abs(chestX - S.player.x) < CHEST_MIN_DIST) {
            const roomLeft = S.player.x - chestMinX, roomRight = chestMaxX - S.player.x;
            chestX = roomRight >= roomLeft
                ? Math.min(chestMaxX, S.player.x + CHEST_MIN_DIST)
                : Math.max(chestMinX, S.player.x - CHEST_MIN_DIST);
        }
        S.patReward = { phase: 'chest', t0: gnow(), x: chestX };
        ui.combatStatus.textContent = 'A chest has appeared! Walk up to it and click it.';
    }
    function patChestInteract() {
        if (!S.patReward || S.patReward.phase !== 'chest') return;
        if (gnow() - S.patReward.t0 < 600) return;   // still appearing
        if (Math.abs(S.player.x - S.patReward.x) > 210) { ui.combatStatus.textContent = 'Walk up to the chest first.'; return; }
        S.patReward.phase = 'open'; S.patReward.openAt = gnow();
        playSfx('chest-open', 1);
        setTimeout(patShowRewards, CHEST_REWARDS_AT_MS);   // V9.80: after the lid is up and the light is pouring out
    }
    function patShowRewards() {
        if (!S.patReward) return;
        S.patReward.phase = 'rewards';
        const taken = new Set();
        const ov = document.createElement('div');
        ov.id = 'pat-reward-overlay'; ov.className = 'overlay';
        ov.style.cssText = 'position:fixed;inset:0;z-index:10040;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6);';
        const box = document.createElement('div');
        box.className = 'overlay-box center inventory-box';
        box.innerHTML = '<div class="inventory-kicker">THE CHEST OPENS</div><h2 class="story-title">REWARDS</h2><div class="inventory-capacity">Take what you earned.</div><div class="inventory-slots gg-reward-slots"></div><div class="inv-panel-note gg-reward-note"></div><button type="button" class="primary gg-reward-done" disabled>CONTINUE</button>';
        const grid = box.querySelector('.gg-reward-slots'), note = box.querySelector('.gg-reward-note'), done = box.querySelector('.gg-reward-done');
        grid.style.cssText = 'grid-template-columns:repeat(auto-fit,minmax(150px,210px)) !important;justify-content:center !important;';
        const finish = () => { ov.remove(); S.patReward = null; endCombat(true); };
        PAT_REWARDS.forEach(r => {
            const b = document.createElement('button');
            b.type = 'button'; b.className = 'inventory-slot inventory-filled gg-reward';
            b.innerHTML = `<img src="${r.img}?v=11940" alt="${r.name}" draggable="false" style="width:112px;height:112px;object-fit:contain;display:block;margin:0 auto"><span style="font-size:.95rem!important;max-width:100%">${r.name}</span>`;
            b.style.aspectRatio = 'auto'; b.style.padding = '14px 8px'; b.style.cursor = 'default';
            b.addEventListener('mouseenter', () => { note.textContent = r.desc; });
            b.addEventListener('click', () => {   // V11.79: only TAKE ALL takes things; clicking an item just reads it
                if (!b.dataset.takeAll || taken.has(r.id)) return; taken.add(r.id); r.apply(); playSfx('pickup', 1);
                b.style.opacity = '.45'; b.querySelector('span').textContent = r.name + ' ✓'; note.textContent = r.desc;
                if (r.id === 'veil') { unlockControl('veil'); note.textContent = r.desc + ' Press ' + actionHint('veil') + ' in a fight to put it on. (It sits in quick slot 1; you can move it in your backpack.)'; }   // V10.70: introduces the veil button
                if (taken.size === PAT_REWARDS.length) done.disabled = false;
            });
            grid.appendChild(b);
        });
        const takeAll = document.createElement('button');
        takeAll.type = 'button'; takeAll.textContent = 'TAKE ALL'; takeAll.className = 'inventory-close-button';
        takeAll.addEventListener('click', () => { grid.querySelectorAll('.gg-reward').forEach(b => { b.dataset.takeAll = '1'; b.click(); }); });
        box.insertBefore(takeAll, done);
        done.addEventListener('click', finish);
        ov.appendChild(box); document.body.appendChild(ov);
    }
    function drawChestVines(c, cx, baseY, a) {
        // V9.80: a chopped piece of Scarlett's wisteria vine art, draped across the foot of the chest to hide its cut-off base
        // V9.82: re-cropped with both ends tapering into a natural curl (the old crop had a hard cross-section
        // cut on one side), and drawn noticeably smaller - it was covering roughly half the chest.
        if (!(chestVinesImg.complete && chestVinesImg.naturalWidth)) return;
        const w = 230 * 0.76, h = w * chestVinesImg.naturalHeight / chestVinesImg.naturalWidth;   // V9.82: scaled down with the chest (CHEST_K in drawPatChest)
        c.save(); c.globalAlpha = a;
        c.drawImage(chestVinesImg, cx - w / 2, baseY - h * 0.5, w, h);
        c.restore();
    }
    function drawPatChest(c, nowMs) {
        const R = S.patReward, t = nowMs - R.t0, cx = R.x, fy = S.player.y + OLLY_DRAW_FOOT_OFFSET + 14;   // V9.80: the same ground line Olly's feet are on
        if (chestPack.img.complete && chestPack.img.naturalWidth) {   // V9.80: the real chest (falls in, waits closed, opens when clicked)
            const drop = 0, dy = 0, appear = Math.min(1, t / 700);   // V9.80: it appears in a puff of purple smoke instead of dropping in
            if (appear < 1) patPuffs(c, cx, fy, 1 - appear * .6, nowMs, 14);
            const opening = R.phase === 'open' || R.phase === 'rewards';
            const oi = opening ? Math.min(chestPack.frames.length - 1, Math.floor((nowMs - R.openAt) / CHEST_FRAME_MS)) : 0;
            const CHEST_K = 0.76;   // V9.82: the chest felt "absolutely massive" - shrink it and everything tied to its size
            c.save(); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(cx, fy + 6, 120 * CHEST_K * (1 - drop * .5), 15, 0, 0, Math.PI * 2); c.fill(); c.restore();
            const glowK = opening ? Math.max(0, Math.min(1, (oi - 20) / 40)) : 0;
            if (!opening && t > 700) {   // a soft pulsing pink glow while it waits
                c.save(); c.translate(cx, fy + dy); const g = c.createRadialGradient(0, -90 * CHEST_K, 10, 0, -90 * CHEST_K, 210 * CHEST_K); const a = .28 + .12 * Math.sin(nowMs / 260);
                g.addColorStop(0, `rgba(255,170,210,${a})`); g.addColorStop(1, 'rgba(255,120,190,0)'); c.fillStyle = g; c.fillRect(-230, -320, 460, 400); c.restore();
            }
            if (glowK > 0) {   // golden light pouring out of the open chest
                c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(cx, fy - 120 * CHEST_K, 10, cx, fy - 120 * CHEST_K, 120 + glowK * 230);
                g.addColorStop(0, `rgba(255,214,120,${.55 * glowK})`); g.addColorStop(1, 'rgba(255,170,60,0)'); c.fillStyle = g; c.fillRect(cx - 400, fy - 450, 800, 560); c.restore();
            }
            drawChainAtlasFrame(c, chestPack, oi, cx, fy + dy, 'left', chestPack.scale * CHEST_K, appear, 0, 0);
            drawChestVines(c, cx, fy + dy, appear);   // V9.80: foliage hides the chest's cut-off base
            if (R.phase === 'chest' && t > 800 && Math.abs(S.player.x - R.x) <= 210) {
                c.save(); c.font = '700 30px "Cormorant Garamond", Georgia, serif'; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = '#1a0c18'; c.fillStyle = '#ffe3ee';
                const by = fy - 230 * CHEST_K + Math.sin(nowMs / 240) * 5; c.strokeText('CLICK TO OPEN', cx, by); c.fillText('CLICK TO OPEN', cx, by); c.restore();
            }
            return;
        }
        // (fallback while the sheet is still loading: the old shape-drawn chest)
        const drop = Math.max(0, 1 - t / 650), bounce = t > 650 && t < 950 ? Math.sin((t - 650) / 300 * Math.PI) * 14 : 0;
        const dy = -(drop * drop) * 520 - bounce;
        const opening = R.phase === 'open' || R.phase === 'rewards', op = opening ? Math.min(1, (nowMs - R.openAt) / 700) : 0;
        c.save();
        c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(cx, fy + 6, 92 * (1 - drop * .5), 14, 0, 0, Math.PI * 2); c.fill();
        c.translate(cx, fy + dy);
        if (!opening && t > 700) { const g = c.createRadialGradient(0, -60, 10, 0, -60, 190); const a = .28 + .12 * Math.sin(nowMs / 260); g.addColorStop(0, `rgba(255,170,210,${a})`); g.addColorStop(1, 'rgba(255,120,190,0)'); c.fillStyle = g; c.fillRect(-200, -260, 400, 400); }
        const W = 150, H = 82;
        const body = c.createLinearGradient(0, -H, 0, 0); body.addColorStop(0, '#5a2f3c'); body.addColorStop(1, '#2b1620');
        c.fillStyle = body; c.strokeStyle = '#d8b66a'; c.lineWidth = 4;
        c.beginPath(); c.roundRect(-W / 2, -H, W, H, 8); c.fill(); c.stroke();
        c.fillStyle = '#d8b66a'; c.fillRect(-W / 2 + 22, -H, 12, H); c.fillRect(W / 2 - 34, -H, 12, H);
        // lid (tilts up when opening)
        c.save(); c.translate(-W / 2, -H); c.rotate(-op * 1.15);
        const lid = c.createLinearGradient(0, -44, 0, 0); lid.addColorStop(0, '#6d3846'); lid.addColorStop(1, '#40212c');
        c.fillStyle = lid; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(W / 2, -64, W, 0); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#d8b66a'; c.fillRect(22, -30, 12, 30); c.fillRect(W - 34, -30, 12, 30);
        c.restore();
        if (op < 1) { c.fillStyle = '#f0d48a'; c.beginPath(); c.roundRect(-11, -H - 6, 22, 26, 4); c.fill(); c.strokeStyle = '#7a5a1c'; c.lineWidth = 2; c.stroke(); }
        if (opening) { const g = c.createRadialGradient(0, -H, 5, 0, -H, 40 + op * 220); g.addColorStop(0, `rgba(255,240,200,${.9 * (1 - op * .3)})`); g.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = g; c.fillRect(-300, -H - 260, 600, 340); }
        c.restore();
        if (R.phase === 'chest' && t > 800 && Math.abs(S.player.x - R.x) <= 210) {
            c.save(); c.font = '700 30px "Cormorant Garamond", Georgia, serif'; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = '#1a0c18'; c.fillStyle = '#ffe3ee';
            const by = fy - 150 + Math.sin(nowMs / 240) * 5; c.strokeText('CLICK TO OPEN', cx, by); c.fillText('CLICK TO OPEN', cx, by); c.restore();
        }
    }
    // V10.76: she really moves PAT_STEP_DX forward the instant she starts to drop or rise, and the drawing starts
    // from where she was and glides over across `ms` - so together with the height change it reads as a diagonal
    // step. Never steps past Olly or off the arena.
    function patTakeStep(nowMs, ms) {
        patTransSmokeAt = nowMs;
        const d = patFace === 'left' ? -1 : 1;
        const room = (S.player.x - S.zombieCombatX) * d - 100;   // stop 100px short of Olly if he's in front of her
        let step = PAT_STEP_DX;
        if (room > -100 && room < step) step = Math.max(0, room);
        const nx = Math.max(170, Math.min(COMBAT_W - 170, S.zombieCombatX + d * step));
        patStepDx = S.zombieCombatX - nx;   // drawn offset: starts back where she was
        S.zombieCombatX = nx;
        patStepAt = nowMs; patStepMs = ms;
    }
    // V10.76: low smoke that hugs the floor around her feet (patPuffs below rises up from the floor instead).
    function patFootSmoke(c, x, y, p, nowMs) {
        if (p <= .01) return;
        c.save();
        for (let i = 0; i < 12; i++) {
            const r1 = Math.sin(i * 91.7) * 43758.5453, rr = r1 - Math.floor(r1);
            const side = i % 2 ? 1 : -1, u = ((nowMs / 1600) + i / 12) % 1;
            const px = x + side * (20 + rr * 110 + u * 70), py = y - 6 - rr * 34 - u * 22, rad = 34 + rr * 26 + u * 30;
            const a = p * (1 - u * .6) * .6;
            const g = c.createRadialGradient(px, py, 0, px, py, rad);
            g.addColorStop(0, `rgba(196,128,255,${a})`); g.addColorStop(.55, `rgba(120,50,190,${a * .65})`); g.addColorStop(1, 'rgba(70,20,120,0)');
            c.fillStyle = g; c.beginPath(); c.ellipse(px, py, rad * 1.5, rad * .7, 0, 0, Math.PI * 2); c.fill();
        }
        c.restore();
    }
    // V10.77: the hidden layer her pictures are mixed on before being drawn (same size as the game canvas).
    let patLayerCanvas = null;
    function patLayer(c) {
        const w = c.canvas.width, h = c.canvas.height;
        if (!patLayerCanvas) patLayerCanvas = document.createElement('canvas');
        if (patLayerCanvas.width !== w || patLayerCanvas.height !== h) { patLayerCanvas.width = w; patLayerCanvas.height = h; }
        return patLayerCanvas;
    }
    function patPuffs(c, x, y, p, nowMs, n) {
        if (p <= .01) return;
        c.save();
        for (let i = 0; i < n; i++) {
            const u = ((nowMs / 1250) + i / n) % 1, r1 = Math.sin(i * 12.9898) * 43758.5453, rr = r1 - Math.floor(r1);
            const px = x + (rr - .5) * 150 * (.5 + u), py = y - 14 - u * (120 + (i % 4) * 38), rad = 26 + u * 62 + (i % 3) * 9;
            const a = p * (1 - u) * Math.min(1, u / .12) * .55;
            const g = c.createRadialGradient(px, py, 0, px, py, rad);
            g.addColorStop(0, `rgba(196,128,255,${a})`); g.addColorStop(.55, `rgba(120,50,190,${a * .6})`); g.addColorStop(1, 'rgba(70,20,120,0)');
            c.fillStyle = g; c.beginPath(); c.arc(px, py, rad, 0, Math.PI * 2); c.fill();
        }
        c.restore();
    }
    function drawPatriciaCombat(c, enemyX, enemyY, nowMs) {
        if (S.patReward && S.patReward.phase !== 'cutscene') { drawPatChest(c, nowMs); return; }
        const st = S.zombieCombatState;
        const frame = getPatriciaFrame(nowMs);
        if (!frame.pack?.img?.complete || !frame.pack.img.naturalWidth) return;   // V9.80: her art is still loading: draw nothing (never another character's last frame)
        const locked = (st === 'lunge' || st === 'jab' || st === 'lightning' || st === 'vstrike' || st === 'smoke' || st === 'phurt' || st === 'stage2' || st === 'death' || st === 'intro' || patPlayingRecover());   // V9.82: 'intro' added - the 3-2-1 clip was recomputing her facing from Olly's live x every frame while he's still walking into place, so she flipped left/right mid-cutscene
        let face;
        if (S.enemyLeaving) face = S.enemyLeaving.dir < 0 ? 'left' : 'right';
        else if (locked) face = patFace;
        else { face = S.player.x < enemyX ? 'left' : 'right'; patFace = face; }
        const drawFace = frame.flipArt ? (face === 'left' ? 'right' : 'left') : face;
        // V10.77: per Scarlett - she "flashes" when hit (half-health kneel, second hurt reaction). The hit used to make her
        // see-through (alpha .75) for a split second; now she stays solid and gets a brief red tint instead (see patLayer below).
        const alpha = frame.alpha ?? 1;
        // floor shadow
        if (st !== 'death' && st !== 'stage2' && !patGone()) {   // V10.61: no floor shadow during stage2 (half-health animation) per Scarlett
            c.save(); c.fillStyle = SH(.30);
            c.beginPath(); c.ellipse(enemyX, CHAIN_FLOOR_Y + 6, 74, 12, 0, 0, Math.PI * 2); c.fill(); c.restore();
        }
        // V9.36: warning rings flash twice during the wind-up, then go (red = dodge or jump, yellow = only jumping works, purple = special ability)
        const ringY = CHAIN_FLOOR_Y + 8, tt = nowMs - S.zombieCombatStateStart;
        if (st === 'lunge') drawAttackRing(c, enemyX, ringY, PAT_LUNGE_RANGE, 'red', tt / PAT_LUNGE_WINDUP_MS, tt >= PAT_LUNGE_WINDUP_MS, nowMs, PAT_LUNGE_WINDUP_MS);
        else if (st === 'jab') {
            drawAttackRing(c, patJabZoneX(enemyX, drawFace), ringY, PAT_JAB_ZONE_LEN / 2, 'pink', tt / PAT_JAB_WINDUP_MS, tt >= PAT_JAB_WINDUP_MS, nowMs, PAT_JAB_WINDUP_MS);   // V11.43: the ring now marks the spray's REAL danger zone (a long flat oval in front of her, from just before the tip outwards), not a circle round her   // V10.22: reverted to the pink ring per Scarlett
            // V10.58: per Scarlett - "when her arm is actually up and the spray is coming out, it's
            // unclear that it's still pink." drawAttackRing stops on its own the instant windup ends, so
            // keep a separate, continuously-pulsing pink ring going under her for as long as the stream
            // itself is actually out.
            if (patSpark && !patSpark.dead) drawPulseRing(c, patJabZoneX(enemyX, drawFace), ringY, PAT_JAB_ZONE_LEN / 2, 'pink', nowMs, 380);
        }
        else if (st === 'lightning') drawAttackRing(c, enemyX, ringY, PAT_LIGHT_RANGE, 'yellow', tt / PAT_LIGHT_WINDUP_MS, tt >= PAT_LIGHT_WINDUP_MS, nowMs, PAT_LIGHT_WINDUP_MS);
        else if (st === 'smoke') {
            const pr = tt / PAT_SMOKE_REAPPEAR_AT_MS;
            if (tt < PAT_SMOKE_GONE_AT_MS) drawAttackRing(c, enemyX, ringY, 150, 'purple', pr, false, nowMs, PAT_SMOKE_REAPPEAR_AT_MS);   // her own ring: she is using a special ability
            drawAttackRing(c, patVanishX, ringY, 230, 'purple', pr, false, nowMs, PAT_SMOKE_REAPPEAR_AT_MS);                                // where she will strike
        }
        else if (st === 'vstrike') {
            // V10.58: per Scarlett - "the red ring still needs to flash underneath her when she's doing
            // the actual swipe. Otherwise, it's unclear to the player that she's going to attack" - there
            // was previously no ring branch for 'vstrike' at all (the vanish/reappear combo only rang the
            // purple 'smoke' rings above, for the vanish itself). This adds the missing telegraph: a
            // normal flashing red ring through her short reappear windup, then a continuously-pulsing red
            // ring for the actual swing (same active-phase treatment as the jab's pink ring above).
            drawAttackRing(c, enemyX, ringY, PAT_LUNGE_RANGE, 'red', tt / PAT_VSTRIKE_APPEAR_MS, tt >= PAT_VSTRIKE_APPEAR_MS, nowMs, PAT_VSTRIKE_APPEAR_MS);
            if (tt >= PAT_VSTRIKE_APPEAR_MS) drawPulseRing(c, enemyX, ringY, PAT_LUNGE_RANGE, 'red', nowMs, 340);   // V10.76: ring drawn at the real hit range (was 40px smaller), so inside the ring = hit
        }
        // V9.41: our own soft purple smoke puffs on top of the clip (hides hard edges, makes the vanish / reappear flow)
        if (st === 'smoke') {
            const cl = v => Math.max(0, Math.min(1, v));
            patPuffs(c, enemyX, CHAIN_FLOOR_Y, cl(tt / 350) * (1 - cl((tt - PAT_SMOKE_GONE_AT_MS) / 500)), nowMs, 16);
            patPuffs(c, patVanishX, CHAIN_FLOOR_Y, cl((tt - (PAT_SMOKE_REAPPEAR_AT_MS - 700)) / 400) * (1 - cl((tt - PAT_SMOKE_REAPPEAR_AT_MS) / 400)), nowMs, 16);
        } else if (st === 'vstrike') patPuffs(c, enemyX, CHAIN_FLOOR_Y, 1 - Math.min(1, tt / 500), nowMs, 14);
        const packName = Object.keys(patAtlas).find(k => patAtlas[k] === frame.pack);
        const rs = PAT_SCALE * PAT_SIZE_K * (PAT_PACK_K[packName] || 1) * 1;
        let dy = -((PAT_FOOT_SRC[packName] || 0) + (frame.dySrc || 0)) * rs;   // keeps her feet on the same line in every clip
        // V9.90: per Scarlett, the sword lunge reads as hitting too high - the blade swings well above Olly even
        // though the hit (applyZombieDamage) has no vertical check at all, so it always lands regardless. Nudging
        // her down a touch for just the strike half (not the windup raise) brings the blade closer to his height
        // without disturbing the windup pose or her feet in every other clip.
        // V10.46: now that standalone 'lunge' is unreachable (removed as its own attack - see
        // patChooseAttack) and 'vstrike' (the vanish-combo's own sword strike) is the ONLY path this
        // swing ever plays through, the height nudge needs to apply there too, or it never actually
        // runs in real gameplay. 'lunge' kept here too in case it's ever re-enabled some other way.
        // V10.63: added jab/spray nudge (same idea — lower Patricia so the spray visually connects with
        // Olly) and smooth fade-out when any nudged state ends, fixing the snap-to-full-height at the
        // end of vstrike/lunge that Scarlett reported.
        {
            let nudgeDy = 0; patNudgeNow = 0;
            const elapsed = nowMs - S.zombieCombatStateStart;
            if ((st === 'lunge' && elapsed >= PAT_LUNGE_WINDUP_MS) ||
                (st === 'vstrike' && elapsed >= PAT_VSTRIKE_APPEAR_MS))
                nudgeDy = PAT_LUNGE_STRIKE_DY_NUDGE * rs;
            else if (st === 'jab' && elapsed >= PAT_JAB_WINDUP_MS)
                nudgeDy = PAT_JAB_DY_NUDGE * rs;
            if (nudgeDy > 0) {
                if (patNudgeDyLast === 0) { patNudgeInStart = nowMs; if (st !== 'phurt') patTakeStep(nowMs, PAT_NUDGE_IN_MS); }   // V10.76: she's starting to drop: step + smoke
                const inT = Math.min(1, (nowMs - patNudgeInStart) / PAT_NUDGE_IN_MS);
                patNudgeNow = nudgeDy * (1 - (1 - inT) * (1 - inT)); dy += patNudgeNow;   // V10.76: eases down instead of snapping
                patNudgeDyLast = nudgeDy;
                patNudgeFadeStart = 0;
            } else if (patNudgeDyLast > 0) {
                if (!patNudgeFadeStart) { patNudgeFadeStart = nowMs; if (st !== 'phurt' && st !== 'stage2' && st !== 'death') patTakeStep(nowMs, PAT_NUDGE_FADE_MS); }   // V10.99: no step/smoke when she is interrupted (sneak attack glitch)   // V10.76: she's starting to rise: step + smoke
                const fadeT = Math.min(1, (nowMs - patNudgeFadeStart) / PAT_NUDGE_FADE_MS);
                patNudgeNow = patNudgeDyLast * (1 - fadeT); dy += patNudgeNow;
                if (fadeT >= 1) { patNudgeDyLast = 0; patNudgeFadeStart = 0; }
            }
        }
        // V9.54: breathing while she stands still + a flinch on every hit (scaled around her feet)
        if (S.zombieCombatWalkIndex !== patLastWalkIdx) { patLastWalkIdx = S.zombieCombatWalkIndex; patWalkMovedAt = nowMs; }
        let sx = 1, sy = 1, shx = 0;
        if ((st === 'chase' || st === 'recover' || st === 'ready' || st === 'intro') && nowMs - patWalkMovedAt > 90) {
            const ph = nowMs / 1000 * 2 * Math.PI / 2.4, b = Math.sin(ph);
            sy = 1 + .014 * b; sx = 1 - .007 * b; shx = Math.sin(ph * .5) * 1.5;
        }
        if (st === 'phurt' && S.patStunning && nowMs - S.zombieCombatStateStart > 1300) shx += Math.sin(nowMs / 150) * 4;   // dizzy sway while stunned
        const kd = nowMs - patHitKickAt;
        if (kd >= 0 && kd < 200) { const kp = 1 - kd / 200; shx += Math.sin(kd * .09) * 8 * kp; sy *= 1 - .04 * kp; sx *= 1 + .025 * kp; }
        const stepK = Math.max(0, 1 - (nowMs - patStepAt) / patStepMs);
        shx += patStepDx * stepK * stepK;   // V10.76: the step's leftover distance shrinks to 0, so she glides diagonally into her new spot
        c.save(); c.translate(shx, 0); c.translate(enemyX, CHAIN_FLOOR_Y); c.scale(sx, sy); c.translate(-enemyX, -CHAIN_FLOOR_Y); c.translate(0, dy);
        // V9.80: when her picture set changes (walk -> stand, stand -> attack, attack -> stand...) the old picture dissolves into the new one over ~200 ms instead of snapping (that was the "flash into a different pose").
        // V9.81: EXCEPT into/out of her 3-2-1 intro clip - that pose is so different from everything else that blending the two together just looked like two Patricias on screen at once. Cut cleanly there instead.
        // V10.60: same exclusion for her new 'dialogue' pack (separate clip now, see beginBossPrefight) - also a hard cut, never blended.
        if (!frame.hide && patLastDraw && patLastDraw.pack !== frame.pack && patLastDraw.face === drawFace && nowMs - patLastDraw.t < 150 && frame.pack !== patAtlas.intro && patLastDraw.pack !== patAtlas.intro && frame.pack !== patAtlas.dialogue && patLastDraw.pack !== patAtlas.dialogue) patXfade = { ...patLastDraw, start: nowMs };
        const patIsClip = p => p === patAtlas.lrecover || p === patAtlas.srecover || p === patAtlas.srise;
        const xk = patXfade ? (nowMs - patXfade.start) / (patIsClip(patXfade.pack) ? 350 : patXfade.pack === patAtlas.lightning && !patIsClip(frame.pack) ? PAT_XFADE_LIGHT_MS : 200) : 1;   // V10.77: a slower dissolve out of the lightning pose
        // V10.63: per Scarlett - "can we add a very thin black outline to Pat, because even with this
        // new change I still feel she has an outline, and it's bothering me." A subtle shadow blur
        // around every draw call masks any remaining chroma-key edge artefacts.
        // V10.64: bumped from 2 to 5 — per Scarlett the thin outline was still visible at 2.
        // This dark shadow masks any remaining chroma-key edge artefacts around Patricia.
        // V10.77: per Scarlett - she flashed light/dark and her grey outline pulsed during the half-health kneel and the
        // second hurt reaction. Cause: the blend between two pictures drew the second one ON TOP of the first, each with
        // its own dark shadow, so the outline (and her soft edges) doubled up mid-blend and snapped back at every new
        // picture - a pulse each frame. Now both pictures are mixed on a separate hidden layer first (a true 50/50 style
        // crossfade, edges never doubled), and the finished picture is drawn once, with one shadow.
        const L = patLayer(c);
        const lc = L.getContext('2d');
        lc.setTransform(1, 0, 0, 1, 0, 0); lc.clearRect(0, 0, L.width, L.height);
        lc.setTransform(c.getTransform());
        lc.imageSmoothingEnabled = c.imageSmoothingEnabled; lc.imageSmoothingQuality = c.imageSmoothingQuality;
        const blendNext = !frame.hide && frame.next != null && frame.next !== frame.index && frame.frac > .02 && (packName === 'jab' || packName === 'hurtm' || packName === 'hurtm2' || packName === 'lunge' || packName === 'lightning' || packName === 'lrecover' || packName === 'srecover' || packName === 'srise' || packName === 'intro' || packName === 'stage2');
        const mainA = alpha * (patXfade && xk < 1 ? Math.min(1, xk * 1.6) : 1);
        if (!frame.hide) {
            // (V9.80/V9.83 blend into the next picture, so frames don't look "bitty")
            drawChainAtlasFrame(lc, frame.pack, frame.index, enemyX, CHAIN_FLOOR_Y, drawFace, rs, mainA * (blendNext ? 1 - frame.frac : 1), 0, 0);
            if (blendNext) {
                lc.globalCompositeOperation = 'lighter';   // adds the two weighted pictures = an exact crossfade
                drawChainAtlasFrame(lc, frame.pack, frame.next, enemyX, CHAIN_FLOOR_Y, drawFace, rs, mainA * frame.frac, 0, 0);
                lc.globalCompositeOperation = 'source-over';
            }
            patLastDraw = { pack: frame.pack, index: frame.index, rs, dy, face: drawFace, t: nowMs };
        }
        if (patXfade && xk < 1 && !frame.hide) {   // V9.80: the old clip's last picture dissolves out behind the new one
            lc.save(); lc.translate(0, patXfade.dy - dy);
            lc.globalCompositeOperation = 'destination-over';
            drawChainAtlasFrame(lc, patXfade.pack, patXfade.index, enemyX, CHAIN_FLOOR_Y, patXfade.face, patXfade.rs, alpha * (1 - xk), 0, 0);
            lc.restore();
        } else patXfade = null;
        // V11.66: no hit flash on any enemy (Scarlett, 20 Dec): hits show the hurt animation, shake and sound only
        lc.setTransform(1, 0, 0, 1, 0, 0);
        // V10.63/V10.64: one thin dark shadow around her masks leftover green-screen edges - now applied once, to the finished picture
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
        c.shadowColor = 'rgba(0,0,0,0.65)'; c.shadowBlur = 5; c.shadowOffsetX = 0; c.shadowOffsetY = 0;
        c.drawImage(L, 0, 0);
        c.restore();
        c.restore();
        // V10.76 (first built V10.66): per Scarlett - purple smoke when she drops into / rises out of the umbrella spray
        // or the sword strike. Lasts longer now (1.2s) and hugs her feet, so it covers the step.
        {
            const ts = nowMs - patTransSmokeAt;
            if (ts >= 0 && ts < PAT_TRANS_SMOKE_MS && st !== 'death' && st !== 'stage2') {
                const p = Math.min(1, ts / 120) * (1 - Math.max(0, (ts - 450) / (PAT_TRANS_SMOKE_MS - 450)));
                const sxm = enemyX + patStepDx * Math.max(0, 1 - ts / patStepMs) * .5;   // centred between where she was and where she's going
                const smokeY = CHAIN_FLOOR_Y + patNudgeNow;   // V10.99: she is lowered during the sword/spray, so the smoke sits at HER feet, not at the old floor line
                patFootSmoke(c, sxm, smokeY, .95 * p, nowMs);
                patPuffs(c, sxm, smokeY, .7 * p, nowMs, 12);
            }
        }
        // V9.89: her new umbrella 3-2-1 clip - per Scarlett, purple smoke should swirl around the
        // umbrella tip as she sways (the clip is a held pose with no single "tap" frame, so this is
        // ambient rather than a one-shot triggered on contact). Reuses patPuffs' own gradient/motion,
        // anchored to the tip's position in THIS clip's own source frame (offset from its own anchor,
        // found by probing the keyed frames), scaled/mirrored the same way her art itself is.
        // V9.91: per Scarlett, the smoke should only show while she's actually twirling the umbrella, not
        // the whole clip (it previously ran constantly, which read as a static sway). The clip's own frame
        // widths already tell us this directly - she's noticeably wider (arms/umbrella swung outward) during
        // each twirl and back to her resting ~524px width between them - so "twirl intensity" is derived
        // straight from that instead of a guessed, hand-picked frame range.
        // V10.60: gated on zombieIntroActive now - she's only holding/twirling the umbrella during
        // the 3-2-1 countdown (the re-keyed 'intro' pack); the new pre-fight 'dialogue' clip has her
        // hands free, so there's no umbrella tip to swirl smoke around during that earlier phase.
        if (st === 'intro' && S.zombieIntroActive) {
            // V11.43: a CONTINUOUS purple smoke spiral rising from the umbrella tip (rebuilt per Scarlett: the old puffs were weak, only
            // showed during twirls, and sat beside the umbrella). Every puff is born exactly at the tip, using the tip position of the clip
            // frame playing at that instant (blended between frames), then corkscrews upward, widening and fading as it drifts.
            const nIntro = patAtlas.intro.frames.length, period = 2 * (nIntro - 1);
            const dirX = drawFace === 'left' ? 1 : -1;
            const startMs = S.zombieCombatStateStart;
            const tipAt = (tMs) => {   // tip [x, y] (relative to her feet) at time tMs, smoothly between frames, same ping-pong as the drawing
                const tt = (Math.max(0, tMs - startMs) / PAT_INTRO_FRAME_MS) % period, f = tt <= nIntro - 1 ? tt : period - tt;
                const i0 = Math.min(nIntro - 1, Math.floor(f)), i1 = Math.min(nIntro - 1, i0 + 1), k = f - i0;
                return [PAT_INTRO_TIPS[i0][0] * (1 - k) + PAT_INTRO_TIPS[i1][0] * k, PAT_INTRO_TIPS[i0][1] * (1 - k) + PAT_INTRO_TIPS[i1][1] * k];
            };
            const N = 64, LIFE = 2000;
            const ramp = Math.min(1, (nowMs - startMs) / 500);   // stream eases in at the start of the clip
            const parts = [];
            for (let i = 0; i < N; i++) {
                const u = ((nowMs / LIFE) + i / N) % 1;
                parts.push({ i, u });
            }
            parts.sort((p, q) => q.u - p.u);   // oldest (highest) first, so fresh smoke draws on top
            c.save();
            for (const { i, u } of parts) {
                const born = nowMs - u * LIFE, tp = tipAt(born);
                const ang = u * Math.PI * 2 * 2.4 + i * 0.11;               // 2.4 turns over its life = the spiral
                const rr = (5 + u * 34) * rs;                                // spiral widens as it rises
                const px = enemyX + dirX * tp[0] * rs * 1.05 + Math.cos(ang) * rr + Math.sin(born / 700) * u * 14 * rs;   // slow sideways drift
                const py = CHAIN_FLOOR_Y + dy + tp[1] * rs - u * 190 * rs + Math.sin(ang) * rr * .3;                 // squashed circle = seen from the side
                const rad = (13 + u * 34) * rs;
                const a = ramp * Math.min(1, u / .06) * Math.pow(1 - u, 1.2) * .9;
                const g = c.createRadialGradient(px, py, 0, px, py, rad);
                g.addColorStop(0, `rgba(214,150,255,${a})`); g.addColorStop(.5, `rgba(140,60,210,${a * .65})`); g.addColorStop(1, 'rgba(70,20,120,0)');
                c.fillStyle = g; c.beginPath(); c.arc(px, py, rad, 0, Math.PI * 2); c.fill();
            }
            // a steady glow right at the tip where the stream starts
            const t0 = tipAt(nowMs), gx = enemyX + dirX * t0[0] * rs * 1.05, gy = CHAIN_FLOOR_Y + dy + t0[1] * rs, gr = 26 * rs;
            const g0 = c.createRadialGradient(gx, gy, 0, gx, gy, gr);
            g0.addColorStop(0, `rgba(225,170,255,${.7 * ramp})`); g0.addColorStop(1, 'rgba(110,40,180,0)');
            c.fillStyle = g0; c.beginPath(); c.arc(gx, gy, gr, 0, Math.PI * 2); c.fill();
            c.restore();
        }
        // V9.99d: spinning stars above Patricia's head when stunned — per Scarlett, visual indicator so the player
        // knows she's dazed and they have an opening.  Stars fade in after 300ms (once she's visibly reeling) and
        // orbit her head, pulsing size/brightness.
        if (st === 'phurt' && S.patStunning) {
            const stunElapsed = nowMs - S.zombieCombatStateStart;
            const fadeIn = Math.min(1, Math.max(0, (stunElapsed - 300) / 400));
            if (fadeIn > 0) {
                c.save();
                const cx = enemyX, cy = 120;   // above her head (her head sits at ~130-160 during hurt)
                const nStars = 4, orbitR = 36;
                const spin = nowMs / 600;   // one full revolution per 600ms * 2π ≈ every 3.8s
                c.globalAlpha = fadeIn * (.7 + .2 * Math.sin(nowMs / 200));
                for (let s = 0; s < nStars; s++) {
                    const angle = spin + (s / nStars) * Math.PI * 2;
                    const sx = cx + Math.cos(angle) * orbitR;
                    const sy = cy + Math.sin(angle) * orbitR * 0.4;   // squashed orbit for perspective
                    const size = 7 + 2 * Math.sin(nowMs / 300 + s);
                    c.save();
                    c.translate(sx, sy);
                    c.rotate(angle * 1.5);
                    // 4-pointed star
                    c.fillStyle = s % 2 === 0 ? '#ffe066' : '#fff4b0';
                    c.beginPath();
                    for (let p = 0; p < 8; p++) {
                        const r = p % 2 === 0 ? size : size * 0.35;
                        const a2 = (p / 8) * Math.PI * 2 - Math.PI / 2;
                        if (p === 0) c.moveTo(Math.cos(a2) * r, Math.sin(a2) * r);
                        else c.lineTo(Math.cos(a2) * r, Math.sin(a2) * r);
                    }
                    c.closePath(); c.fill();
                    c.restore();
                }
                c.restore();
            }
        }
        updateChainStunMeter(nowMs);
        if (S.patSpeech) drawSpeechBubble(c, enemyX + 10, 100, S.patSpeech.text, nowMs - S.patSpeech.start, S.patSpeech.side ? 130 : -120);   // V10.61: per Scarlett - bubble was floating too far from Patricia now that the tail/pointer line is gone; brought shiftX from -310 to -120 and tipY from 120 to 100 so it sits just above her head
        drawJabCharge(c, enemyX, nowMs);
        drawPatSpark(c, nowMs);
    }
    let patSparkShards = null;   // V9.82: shard burst when the orb hits Olly
    // V9.87: per Scarlett's redesign - the orb no longer holds one fixed look. It continuously
    // crossfades through all three of the reviewed concepts (a glassy "crystal" shell with smoke
    // curling inside it, a dense "swirl" wreath of smoke with no shell, and a sparser "witchlight"
    // of orbiting embers), with heavier smoke throughout than any single one of those drafts had.
    const PAT_ORB_STYLES = ['crystal', 'swirl', 'witch'];
    const PAT_ORB_STYLE_MS = 760;   // how long each style holds before it starts crossfading to the next
    const PAT_ORB_XFADE_MS = 300;   // the overlap during which two styles are both drawn, blended
    function patOrbPhase(ageMs) {
        const cycle = PAT_ORB_STYLE_MS * PAT_ORB_STYLES.length;
        const t = ((ageMs % cycle) + cycle) % cycle;
        const idx = Math.floor(t / PAT_ORB_STYLE_MS);
        const into = t - idx * PAT_ORB_STYLE_MS;
        const xfadeStart = PAT_ORB_STYLE_MS - PAT_ORB_XFADE_MS;
        const w = into > xfadeStart ? (into - xfadeStart) / PAT_ORB_XFADE_MS : 0;
        return { from: PAT_ORB_STYLES[idx], to: PAT_ORB_STYLES[(idx + 1) % PAT_ORB_STYLES.length], w };
    }
    // One style's smoke motif, drawn at the given opacity so two can be crossfaded together.
    // V9.88: per Scarlett ("the colour should be more similar to her smoke, and some wisps should
    // be part of the orb") - every strand/ribbon below is now drawn from the EXACT same 3 color
    // stops as her teleport smoke (patPuffs, just above: 196,128,255 / 120,50,190 / 70,20,120),
    // instead of the lighter pink/magenta tones the first pass used, and drawOrbWisps adds actual
    // soft drifting smoke puffs (patPuffs' own gradient recipe, literally) orbiting the orb itself,
    // so it visibly belongs to the same smoke as the rest of her kit, not just a similar hue.
    function drawOrbWisps(c, x, y, R, nowMs, alpha) {
        if (alpha <= .015) return;
        c.save(); c.globalAlpha = alpha; c.globalCompositeOperation = 'lighter';
        const n = 10;
        for (let i = 0; i < n; i++) {
            const u = ((nowMs / 900) + i / n) % 1;
            const ang = (i / n) * Math.PI * 2 + Math.sin(i * 12.9898) * 2;
            const dist = R * (.25 + u * 1.05);
            const px = x + Math.cos(ang) * dist, py = y + Math.sin(ang) * dist * .85 - u * 18;
            const rad = R * (.18 + u * .32);
            const a = (1 - u) * Math.min(1, u / .12) * .5;
            const g = c.createRadialGradient(px, py, 0, px, py, rad);
            g.addColorStop(0, `rgba(196,128,255,${a})`); g.addColorStop(.55, `rgba(120,50,190,${a * .6})`); g.addColorStop(1, 'rgba(70,20,120,0)');
            c.fillStyle = g; c.beginPath(); c.arc(px, py, rad, 0, Math.PI * 2); c.fill();
        }
        c.restore();
    }
    function drawOrbSmoke(style, c, x, y, R, dir, nowMs, alpha) {
        if (alpha <= .015) return;
        c.save(); c.globalAlpha = alpha; c.globalCompositeOperation = 'lighter';
        if (style === 'crystal') {
            // a thin glass ring (the "shell" read) plus smoke curling just inside it
            c.save(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = alpha * .8;
            c.strokeStyle = 'rgba(216,170,255,.55)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, R, 0, Math.PI * 2); c.stroke();
            c.restore();
            c.save(); c.beginPath(); c.arc(x, y, R * .97, 0, Math.PI * 2); c.clip();
            for (let i = 0; i < 7; i++) {
                const a0 = nowMs / 650 + i * .9;
                c.strokeStyle = i % 2 ? 'rgba(196,128,255,.6)' : 'rgba(120,50,190,.55)'; c.lineWidth = 3.4 - i * .18;
                c.beginPath();
                for (let t = 0; t <= 1; t += .05) { const a = a0 + t * 5.4, rr = R * (.14 + t * .86); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * .82; t === 0 ? c.moveTo(px, py) : c.lineTo(px, py); }
                c.stroke();
            }
            c.restore();
        } else if (style === 'swirl') {
            // a dense wreath of smoke ribbons, no shell - reaches a touch past R for a fuller look
            for (let i = 0; i < 12; i++) {
                const a0 = nowMs / (560 + i * 35) + i * .78;
                const rr0 = R * (.3 + (i % 4) * .23);
                c.strokeStyle = i % 3 === 0 ? 'rgba(196,128,255,.55)' : (i % 3 === 1 ? 'rgba(150,80,220,.5)' : 'rgba(120,50,190,.46)');
                c.lineWidth = 5 - (i % 3);
                c.beginPath();
                for (let t = 0; t <= 1; t += .035) { const a = a0 + t * 6.3, rr = rr0 * (.58 + .52 * Math.sin(t * 6 + i)); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * .88; t === 0 ? c.moveTo(px, py) : c.lineTo(px, py); }
                c.stroke();
            }
        } else {
            // witchlight: a sparser veil plus small orbiting embers
            for (let i = 0; i < 5; i++) {
                const a0 = nowMs / 900 + i * 2.1;
                c.strokeStyle = 'rgba(150,80,220,.42)'; c.lineWidth = 2.3;
                c.beginPath();
                for (let t = 0; t <= 1; t += .06) { const a = a0 + t * 4.2, rr = R * (.52 + t * .55); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * .8; t === 0 ? c.moveTo(px, py) : c.lineTo(px, py); }
                c.stroke();
            }
            for (let i = 0; i < 6; i++) {
                const a = nowMs / 240 + i * (Math.PI * 2 / 6), rr = R * .82, px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * .82;
                const eg = c.createRadialGradient(px, py, 0, px, py, 9); eg.addColorStop(0, 'rgba(255,242,255,1)'); eg.addColorStop(1, 'rgba(120,50,190,0)');
                c.fillStyle = eg; c.beginPath(); c.arc(px, py, 9, 0, Math.PI * 2); c.fill();
            }
        }
        c.restore();
        drawOrbWisps(c, x, y, R, nowMs, alpha);   // the connecting layer - present in every style, same smoke family throughout
    }
    // V10.57: builds the stream - see the big comment above PAT_STREAM_EXTEND_MS. originX/dir/nowMs as
    // before; durationMs is the whole lifetime (extend + hold + retract) the caller wants it active for.
    function makePatSpray(originX, dir, nowMs, durationMs) {
        // V10.55: per Scarlett's correction - the spray has to visually leave the actual tip of the
        // umbrella in HER jab sprite, wherever that tip is at the exact instant she strikes - not a
        // constant offset from Olly's own height, which has nothing to do with where her umbrella is.
        // Measured directly off assets/characters/patricia/atlas/pat-jab.webp: the hit lands at atlas
        // frame 26 (PAT_JAB_WINDUP_FRAMES=23 + PAT_JAB_HIT_IDX=3, the same frame the comment on
        // PATRICIA_ATLAS_DATA.jab calls out as "lands at idx 26"). Cropped that exact frame
        // (atlas [0,1713,710,560], offset [-495,-563]) and found the umbrella tip's own pixel (the
        // leftmost non-transparent point of the sprite in that pose) at local (2, 185.5) - added to the
        // frame's own feet-relative offset, that's PAT_JAB_TIP_DX/DY below: (-493, -377.5), same
        // feet-relative source-pixel space PAT_INTRO_TIP_DX/DY already use for the 3-2-1 intro's smoke.
        const PAT_JAB_TIP_DX = 493, PAT_JAB_TIP_DY = -377.5;
        const PAT_JAB_RS = PAT_SCALE * PAT_SIZE_K * (PAT_PACK_K.jab || 1);
        // V10.63: REVERTED the V10.62 baseY = CHAIN_FLOOR_Y - 110 change. Scarlett clarified: "I asked
        // you to lower Patricia to the same treatment applied to the sword lunge" — not lower the spray
        // itself. The spray position is now back at the umbrella tip's real location, but Patricia herself
        // is lowered during the jab via PAT_JAB_DY_NUDGE (applied in the DY_NUDGE block above), which
        // brings the spray down with her — exactly as the sword lunge's PAT_LUNGE_STRIKE_DY_NUDGE does.
        // The baseY below accounts for Patricia's nudged position: the tip's source-pixel Y offset plus
        // the nudge amount, both scaled to screen pixels.
        const baseY = CHAIN_FLOOR_Y + (PAT_JAB_TIP_DY + PAT_JAB_DY_NUDGE) * PAT_JAB_RS;
        const tipX = originX + dir * PAT_JAB_TIP_DX * PAT_JAB_RS;
        // V10.62: hitbox now starts from the umbrella tip (tipX), not from her torso (nearX was 30px
        // from origin). This way damage only occurs where the VISIBLE spray actually is — Scarlett
        // confirmed "it must be the 'orb' part, so it's still wrong" because the old hitbox covered
        // the invisible space between her torso and the umbrella tip. tipX is kept separately for the
        // muzzle glow drawing position.
        const nearX = tipX;
        return { tipX, nearX, baseY, dir, born: nowMs, durationMs, dead: false };
    }
    // The stream's current reach (0..PAT_STREAM_REACH): shoots out fast, holds at full length, then
    // collapses back at the end - shared by the hit-check and the draw so they always agree on exactly
    // how far it currently extends.
    function patStreamLen(age, durationMs) {
        if (age <= PAT_STREAM_EXTEND_MS) {
            const k = Math.max(0, age / PAT_STREAM_EXTEND_MS);
            return PAT_STREAM_REACH * (1 - (1 - k) * (1 - k));   // ease-out: shoots out fast, settles at full reach
        }
        const retractStart = durationMs - PAT_STREAM_RETRACT_MS;
        if (age >= retractStart) {
            const k = Math.max(0, Math.min(1, (durationMs - age) / PAT_STREAM_RETRACT_MS));
            return PAT_STREAM_REACH * (k * k);   // ease-in: holds near full length, then collapses fast right at the end
        }
        return PAT_STREAM_REACH;
    }
    function updatePatSpark(dt, nowMs) {
        if (!patSpark || patSpark.dead) return;
        const grp = patSpark;
        const age = nowMs - grp.born;
        if (age >= grp.durationMs) { patSpark = null; return; }
        {   // V11.43: the spray's start follows the umbrella tip of the picture playing right now (smoothly between pictures), at her real feet/lowered height
            const pf = Math.max(0, (nowMs - S.zombieCombatStateStart - PAT_JAB_WINDUP_MS) / PAT_JAB_FRAME_MS), i0 = Math.min(PAT_JAB_TIPS.length - 1, Math.floor(pf)), i1 = Math.min(PAT_JAB_TIPS.length - 1, i0 + 1), kk = Math.min(1, pf - i0);
            const tx = PAT_JAB_TIPS[i0][0] * (1 - kk) + PAT_JAB_TIPS[i1][0] * kk, ty = PAT_JAB_TIPS[i0][1] * (1 - kk) + PAT_JAB_TIPS[i1][1] * kk, jrs = PAT_SCALE * PAT_SIZE_K;
            grp.tipX = S.zombieCombatX + grp.dir * -tx * jrs * 1.05;
            grp.nearX = grp.tipX;
            grp.baseY = CHAIN_FLOOR_Y + ty * jrs + patNudgeNow;
        }
        const len = patStreamLen(age, grp.durationMs);
        if (len <= 1) return;   // hasn't reached out far enough to threaten anyone yet
        const farX = grp.nearX + grp.dir * len;   // V10.62: nearX is now at the umbrella tip (see makePatSpray) so the hitbox starts there
        const minX = Math.min(grp.nearX, farX) - 35, maxX = Math.max(grp.nearX, farX) + 35;
        // V10.57: continuous check every frame the stream is extended, not a one-off sweep - per
        // Scarlett, this has to behave like a hose/swinging barrier: standing in it at ANY point while
        // it's out gets you hit, staying crouched the WHOLE time it's out is what gets you through clean.
        // V10.59: per Scarlett - getting hit by the beam must NOT end the attack. "Once it's hit u she
        // stops, which she shouldn't... the point is u need to stay crouched to avoid it." The spray is
        // meant to keep flowing for its full duration regardless of whether Olly's standing in it taking
        // damage - the only thing that should cut it short is Olly landing a punch on HER (see
        // onPatriciaHit's jabActive branch, which nulls patSpark directly). grp.hasHit stops the damage/
        // push/shard-burst from firing more than once per spray, without killing the stream itself.
        if (S.player.x >= minX && S.player.x <= maxX) {
            if (S.crouching) return;                  // V10.16: ducked - the whole stream sails clean overhead
            if (S.player.invuln > nowMs) return;       // dodged some other way
            // V10.76: first touch = the full hit, then a smaller hit every PAT_SPRAY_REHIT_MS for as long as he stays standing in it
            if (grp.hasHit && nowMs - grp.lastHitAt < PAT_SPRAY_REHIT_MS) return;
            const dmg = grp.hasHit ? PAT_SPRAY_REHIT_DAMAGE : PAT_JAB_DAMAGE;
            grp.hasHit = true; grp.lastHitAt = nowMs;
            patSparkShards = { x: S.player.x, y: grp.baseY, t: nowMs };   // burst into purple smoke on impact so the hit is unmistakable
            patDamage(dmg, 1e5, PAT_JAB_PUSH, 'UMBRELLA SPRAY', nowMs, true);   // V9.94: ignoreAir — the stream already did its own hit check, so applyZombieDamage must not re-check airborne
        }
    }
    function drawPatSpark(c, nowMs) {
        // V9.82: on impact with Olly it explodes into purple shards (same deep-purple family as her teleport smoke) - an
        // unmissable burst instead of a silent, sometimes-ambiguous touch.
        // V9.87: per Scarlett ("should explode into little purple sparks and shards") - the jagged shards are joined
        // by a separate, denser flock of small bright sparks (different size/motion/look from the shards, so the
        // burst genuinely reads as two kinds of debris), and the whole thing runs a touch longer so it's unmissable.
        // V10.56: per Scarlett (Dec 3) the whole attack is smoke now, not glass (see the sustained purple
        // stream below) - a sudden burst of hard-edged glass shards right after a smoke spray would look
        // mismatched, so these are now soft smoke puffs too (same palette), blooming outward and up
        // instead of flying and falling like debris.
        // The bright "sparks" flock right below is unchanged - it was always a soft radial glint, not glass.
        if (patSparkShards && nowMs - patSparkShards.t < 520) {
            const k = (nowMs - patSparkShards.t) / 520, sx = patSparkShards.x, sy = patSparkShards.y;
            if (!patSparkShards.pts) {
                patSparkShards.pts = Array.from({ length: 14 }, (_, i) => {
                    const a = (i / 14) * Math.PI * 2 + Math.random() * .4;
                    return { a, speed: 160 + Math.random() * 220, size: 16 + Math.random() * 20 };
                });
                patSparkShards.sparks = Array.from({ length: 20 }, () => {
                    const a = Math.random() * Math.PI * 2;
                    return { a, speed: 280 + Math.random() * 380, size: 1.6 + Math.random() * 2.4 };
                });
            }
            c.save(); c.globalCompositeOperation = 'lighter';
            for (const p of patSparkShards.pts) {
                const dist = p.speed * k, rise = -160 * k * k;
                const px = sx + Math.cos(p.a) * dist, py = sy + Math.sin(p.a) * dist * .6 + rise;
                const a = Math.max(0, 1 - k) * .75;
                const rad = p.size * (.6 + k * .7);
                const g = c.createRadialGradient(px, py, 0, px, py, rad);
                g.addColorStop(0, `rgba(216,170,255,${a})`); g.addColorStop(.55, `rgba(140,60,200,${a * .65})`); g.addColorStop(1, 'rgba(70,20,120,0)');
                c.fillStyle = g; c.beginPath(); c.arc(px, py, rad, 0, Math.PI * 2); c.fill();
            }
            for (const sp of patSparkShards.sparks) {
                const dist = sp.speed * k, fall = 520 * k * k * .5;
                const px = sx + Math.cos(sp.a) * dist, py = sy + Math.sin(sp.a) * dist * .6 + fall;
                const a = Math.max(0, 1 - k * 1.15);
                const sg = c.createRadialGradient(px, py, 0, px, py, sp.size * 3);
                sg.addColorStop(0, `rgba(255,255,255,${a})`); sg.addColorStop(1, 'rgba(190,110,255,0)');
                c.fillStyle = sg; c.beginPath(); c.arc(px, py, sp.size * 3, 0, Math.PI * 2); c.fill();
            }
            c.restore();
            if (k >= 1) patSparkShards = null;
        } else if (patSparkShards) patSparkShards = null;
        if (!patSpark || patSpark.dead) return;
        // V10.57: per Scarlett (Dec 3) - two asks at once here. (1) V10.56 made this purple smoke instead
        // of pink glass, which was right, but it still looked like a brief pass, not what she actually
        // wants: "a constant stream... like a hose... you have to stay ducked underneath it." So this is
        // no longer a handful of things travelling a distance - it's a single continuous band that
        // extends out to its reach almost immediately and then just HOLDS there, flowing, for the rest of
        // the attack (see patStreamLen/PAT_STREAM_* above), the same way a sprayed hose or one of Ninja
        // Warrior's swinging barriers stays a real, sustained threat rather than a one-frame pass.
        const grp = patSpark;
        const age = nowMs - grp.born;
        const len = patStreamLen(age, grp.durationMs);
        if (len > 1) {
            // V10.61: per Scarlett - spray visual must come from the umbrella tip, not her arm/torso.
            // The hitbox (updatePatSpark) still uses nearX so it covers the gap between her and Olly,
            // but the visible spray body now starts at tipX (the actual umbrella tip) and extends outward.
            const visOriginX = grp.tipX;   // visual spray starts at the umbrella tip
            const farX = grp.nearX + grp.dir * len;   // hit reach still from nearX
            const visLen = Math.abs(farX - visOriginX);   // visual length: from tip to the far edge
            // V10.76: per Scarlett - "too transparent and too static... it almost feels like a light beam." Rebuilt as
            // a live spray: everything now flows OUT from the umbrella (nothing sits still), it fans out a little the
            // further it travels, it's more solid, and it has a churning bright core plus fast droplets.
            // Nothing is allowed to sag more than PAT_SPRAY_BAND * 1.2 below the centre line, so a crouching Olly
            // is visibly clear of it.
            const rnd = k => { const r = Math.sin(k) * 43758.5453; return r - Math.floor(r); };
            const lowMax = PAT_SPRAY_BAND * 1.2;
            const spreadAt = u => PAT_SPRAY_BAND * (.45 + .9 * u);   // fans out with distance
            const clampY = y => Math.min(grp.baseY + lowMax, y);
            c.save(); c.globalCompositeOperation = 'lighter';
            // 1) the smoky body: puffs that stream outward and grow as they go
            const nb = Math.max(14, Math.round(visLen / 18));
            for (let i = 0; i < nb; i++) {
                const u = ((age / 650) + i / nb) % 1;
                const px = visOriginX + grp.dir * u * visLen;
                const r1 = rnd(i * 12.9 + 3.1), r2 = rnd(i * 39.2 + 7.7);
                const swirl = Math.sin(u * 11 + age * .011 + i) * PAT_SPRAY_BAND * .45;
                const py = clampY(grp.baseY + (r1 - .5) * spreadAt(u) * 1.4 + swirl);
                const edgeFade = Math.min(1, u / .06) * Math.min(1, (1 - u) / .18);
                const a = .62 * edgeFade;
                const rad = (13 + r2 * 12) * (.7 + u * .9);
                const g = c.createRadialGradient(px, py, 0, px, py, rad);
                g.addColorStop(0, `rgba(222,178,255,${a})`); g.addColorStop(.5, `rgba(150,70,215,${a * .7})`); g.addColorStop(1, 'rgba(70,20,120,0)');
                c.fillStyle = g; c.beginPath(); c.arc(px, py, rad, 0, Math.PI * 2); c.fill();
            }
            // 2) a bright churning core: a wavy ribbon that ripples outward along the stream, thinning at the far end
            const segs = Math.max(12, Math.round(visLen / 26));
            for (let pass = 0; pass < 2; pass++) {
                c.beginPath();
                for (let k = 0; k <= segs; k++) {
                    const u = k / segs, px = visOriginX + grp.dir * u * visLen;
                    const py = grp.baseY + Math.sin(u * 14 - age * .028 + pass * 2.1) * (3 + u * 7) + Math.sin(u * 31 - age * .05) * 2;
                    if (k === 0) c.moveTo(px, py); else c.lineTo(px, py);
                }
                c.lineCap = 'round';
                // the thin pass is broken into dashes that travel outward, so it reads as flowing, not a solid beam
                if (pass) { c.setLineDash([16, 18]); c.lineDashOffset = -age * .9; } else c.setLineDash([]);
                c.strokeStyle = pass ? 'rgba(240,215,255,.38)' : 'rgba(200,130,255,.3)';
                c.lineWidth = pass ? 3 : 12;
                c.stroke();
            }
            c.setLineDash([]);
            // 3) fast droplets that shoot out of the tip and fan out (little streaks, so they read as moving)
            const nd = Math.max(18, Math.round(visLen / 22));
            for (let i = 0; i < nd; i++) {
                const sp = .8 + rnd(i * 5.3) * .6;
                const u = ((age / 300) * sp + rnd(i * 17.1)) % 1;
                const px = visOriginX + grp.dir * u * visLen;
                const py = clampY(grp.baseY + (rnd(i * 2.7) - .5) * spreadAt(u) * 1.6);
                const a = Math.min(1, u / .05) * Math.min(1, (1 - u) / .2) * (.55 + .45 * Math.sin(age * .03 + i));
                c.strokeStyle = `rgba(250,225,255,${a})`; c.lineWidth = 2;
                c.beginPath(); c.moveTo(px, py); c.lineTo(px - grp.dir * (10 + 10 * sp), py); c.stroke();
                const g = c.createRadialGradient(px, py, 0, px, py, 6);
                g.addColorStop(0, `rgba(255,250,255,${a})`); g.addColorStop(1, 'rgba(190,110,255,0)');
                c.fillStyle = g; c.beginPath(); c.arc(px, py, 6, 0, Math.PI * 2); c.fill();
            }
            // 4) muzzle glow at the umbrella tip, pulsing as it sprays
            const mr = 30 + Math.sin(age * .04) * 5;
            const mg = c.createRadialGradient(grp.tipX, grp.baseY, 0, grp.tipX, grp.baseY, mr);
            mg.addColorStop(0, 'rgba(240,210,255,.85)'); mg.addColorStop(.4, 'rgba(190,140,240,.45)'); mg.addColorStop(1, 'rgba(140,60,200,0)');
            c.fillStyle = mg; c.beginPath(); c.arc(grp.tipX, grp.baseY, mr, 0, Math.PI * 2); c.fill();
            c.restore();
        }
    }
    // V9.80: purple smoke gathers and wraps the umbrella tip during the jab wind-up, as a charge-up telegraph.
    // V9.91: per Scarlett's redesign - this used to be a burst of straight pink lines (read as a cartoon star,
    // didn't fit her at all, and didn't connect visually to the orb it led into). Replaced with the same
    // gothic purple smoke family as her teleport (patPuffs/drawOrbWisps), coiling tighter and brighter around
    // the tip as the charge builds, so it reads as the umbrella itself being wrapped in smoke - the same smoke
    // that shoots out and becomes the sustained stream the instant she throws (see PAT_STREAM_* above).
    // V10.62: per Scarlett - "the 'orb' is still forming at her knee instead of after she's raised
    // the umbrella. Even though there should now be no orb." The old drawJabCharge drew a purple
    // charge-up glow at a fixed offset from her body (knee height) during the windup - removed
    // entirely. The windup is now purely visual (her raising-the-umbrella animation) + audio (the
    // charge-up zap sound, which still plays). No visible energy gathering at her body.
    function drawJabCharge(c, enemyX, nowMs) { /* removed — no charge-up orb */ }
    // Fight tuning panel: when her clock is nudged, the times she keeps for herself move with it (back = the same nudge, applied to a time)
    function patShiftClock(back) {
        if (patRecoverClip) patRecoverClip.at = back(patRecoverClip.at);
        patJabChargeSoundAt = back(patJabChargeSoundAt);
        if (patSpark) { patSpark.born = back(patSpark.born); if (patSpark.hasHit) patSpark.lastHitAt = back(patSpark.lastHitAt); }
    }
    return { patShiftClock, drawPatriciaCombat, initPatricia, onPatriciaHit, patChestInteract, patDeathCleanup, patFrozen, patGone, patInvuln, patNote, patSay, triggerPatriciaDefeat, updatePatriciaAI };
}

export { PAT_FLOOR_SHIFT, PAT_HP, PAT_OLLY_SCALE, PAT_STUN_COOLDOWN_MS, PAT_STUN_HITS, PAT_STUN_MS, PAT_STUN_WINDOW_MS, VEIL_IMMUNITY_MS, chestPack, loadPatriciaAssets, patAtlas, preloadPatriciaEssentials };
