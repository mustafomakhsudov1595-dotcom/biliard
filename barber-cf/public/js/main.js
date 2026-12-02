if(qs.get('lat')) S.loc={lat:+qs.get('lat'),lng:+qs.get('lng')};

if(qs.get('tab')==='profile')S.tab='profile';
if(qs.get('style')){S.pickStyle=qs.get('style');S.tab='home'}
render();

