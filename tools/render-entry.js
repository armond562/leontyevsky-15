import { createStage } from '../js/gl/stage.js'; import { full } from '../js/gl/shots.js';
const st = await createStage(document.getElementById('c'), '../', { capture: true, low: false, pr: 1 }); window.st = st;
window.shot = (name, dir = 1, extra = {}, claims = null) => { st.setDir(dir); st.setClaims(new Map(claims || [])); st.apply({ ...full(name), ...extra }); st.frame(3.7, true); st.frame(.016, true); st.frame(.016, true); return 1; }; window.ready = 1;
