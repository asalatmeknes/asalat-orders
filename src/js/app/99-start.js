/* the first drawing, after every other file: a page drawn before the last files are read cannot use what they declare (27/12: the app did not open again once an order was saved) */
applyTheme();applyLang();applyFont();if(WM)workerPage();else{render();startTr();startUnits();if(window.AUTH)AUTH.ready.then(async()=>{if(AUTH.active()&&!session){await acEnter()}render();if(AUTH.active())ntHash()})}
