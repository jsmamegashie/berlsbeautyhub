-- Starting menu, copied from the prices clients saw on the old GitHub site.
-- CHECK EVERY PRICE AND LENGTH with the salon, then edit them in Team app > More > Styles.
insert into services(slug,category,name,blurb,look,price,minutes,sort) values
('knotless-braids','Braids','Knotless braids','Feather-light at the root, so there is less pull on your scalp.','knotless',200,240,1),
('box-braids','Braids','Box braids','Classic squared parts, in the size and length you choose.','box',180,240,2),
('cornrows','Braids','Cornrows','Neat rows braided close to the scalp, straight back or patterned.','cornrows',120,120,3),
('closure-install','Wigs','Closure install','A closure wig laid flat and styled to your face.','wavy',180,120,4),
('frontal-install','Wigs','Frontal install','Ear-to-ear lace, customised hairline, styled any way you like.','sleek',280,150,5),
('wig-revamp','Wigs','Wig revamp','Wash, treat and restyle a wig you already own.','bounce',120,90,6),
('twist-out','Natural','Twist out','Defined, soft curls set on your own hair.','coils',90,90,7),
('wash-and-style','Natural','Wash and style','A proper wash, detangle and simple finish.','waves',80,60,8),
('silk-press','Natural','Silk press','Straight, glossy and swinging, with heat protection first.','press',150,90,9),
('loc-retwist','Locs','Loc retwist','Fresh roots, clean parts, dried and set.','locs',130,90,10),
('loc-styling','Locs','Loc styling','Updos, barrels and braided styles for your locs.','locstyle',150,90,11),
('starter-locs','Locs','Starter locs','Begin your locs with even parts and a plan for upkeep.','starter',250,180,12),
('full-colour','Colour','Full colour','One rich, even shade from root to tip.','colour',350,180,13),
('highlights','Colour','Highlights','Lighter pieces placed where the light would catch them.','highlights',280,180,14),
('toning','Colour','Toning','Refresh faded colour and take out brass.','toning',200,90,15);
insert into addons(name,price,minutes,sort) values
('Hair wash and blow-dry',30,30,1),('Deep conditioning',40,30,2),('Scalp treatment',35,20,3),('Trim',25,15,4),('Hair oiling',20,10,5);
