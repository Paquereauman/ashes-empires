const TOUCHES=`<p><b>Counters.</b> Pikeman &gt; cavalry &gt; archers, slingers and infantry · swordsman &gt; pikeman and buildings<br>archer &gt; pikeman and slow infantry · slinger &gt; archer · battering ram and trebuchet &gt; buildings · cavalry &gt; siege engines and monks · onager &gt; tight groups<br>Arrows are aimed at a point: move sideways to dodge them, unless the enemy knows <b>ballistics</b>.</p><table><tr><td>H then Q</td><td>Hearth, then train a villager (Shift+Q: five)</td></tr>
<tr><td>Grid at the bottom</td><td>Q W E R T / A S D F G / Z X C V B</td></tr>
<tr><td>Villagers: Q · W · E</td><td>build village · build army · repair</td></tr>
<tr><td>Soldiers: Q · W · E · R</td><td>attack · defensive · hold position · patrol</td></tr>
<tr><td>Soldiers: A · S · D · G</td><td>stop · garrison (or Alt+right-click) · firing zone · destroy</td></tr>
<tr><td>Soldiers: Z · X · C · V</td><td>tight line · deep line · scattered · flanks</td></tr>
<tr><td><b>Middle-click</b></td><td>trebuchet, onager: bombard that spot (drag: move the view)</td></tr>
<tr><td>Sheep</td><td>go near it: it joins your Hearth; right-click it with a villager to slaughter it</td></tr>
<tr><td>Deer</td><td>right-click it with a villager to hunt it; soldiers scare it away</td></tr>
<tr><td>Boar</td><td>plenty of meat, but it charges: bring three villagers or more</td></tr>
<tr><td>Enemy fire</td><td>a red circle shows where it will land: get out of it</td></tr>
<tr><td>Wheel · Page Up / Down</td><td>zoom</td></tr>
<tr><td>Hover over the portrait</td><td>strong against / weak against</td></tr>
<tr><td>Wall, gate</td><td>villager: W then A (drag to draw) or S; R or the wheel turns the gate</td></tr>
<tr><td>Gate, drawbridge: Q · W</td><td>raise or lock · keep open</td></tr>
<tr><td>Double-click or Ctrl+click</td><td>all units of the same type on screen</td></tr>
<tr><td>Shift</td><td>add to the selection (click, box or double-click); right-click: plan a route or a list of tasks, shown on the ground</td></tr>
<tr><td><b>Ctrl</b> held while building</td><td>keep placing the same building</td></tr>
<tr><td>Alt held while building</td><td>place freely, without snapping to the neighbours</td></tr>
<tr><td>Scout: Auto-scout button</td><td>explores the map alone</td></tr>
<tr><td>Ctrl or Alt+1…9, then 1…9</td><td>create / recall a group (twice: go there; Ctrl+Shift: add)</td></tr>
<tr><td>H · J · K · L</td><td>Hearth · Barracks · Castle · Siege Workshop</td></tr>
<tr><td>U · N · O · Y</td><td>Forge · University · Granary · Church</td></tr>
<tr><td>Thumbnails at the top left</td><td>everything in progress; click: see the building</td></tr>
<tr><td>Click on a building's queue</td><td>cancel and get a refund</td></tr>
<tr><td>. or : &nbsp;·&nbsp; , or ;</td><td>idle villager · idle soldier</td></tr>
<tr><td>Golden <b>!</b></td><td>this villager has nothing to do</td></tr>
<tr><td>Click again, same spot</td><td>next unit in a tight group</td></tr>
<tr><td><b>Right-click</b> while placing, aiming or dragging a box</td><td>cancel, with no order given</td></tr>
<tr><td>Loaded villager: right-click a drop-off</td><td>bring the load back, then return to work</td></tr>
<tr><td>Ctrl+A · Space · Del</td><td>whole army · center the view · destroy</td></tr>
<tr><td>Tab</td><td>show every blocking tile in red</td></tr>
<tr><td>Esc</td><td>cancel, deselect, then open the game menu (save, load, statistics, quit)</td></tr>
<tr><td>P or F3 · + / −</td><td>pause · speed</td></tr></table><button onclick="SIG.ouvrir()">Report or suggest (F8)</button> <button onclick="JOURNAL.fichier()">Save the log (F9)</button> <button onclick="quitter()">Give up and return to the home page</button>`;
function quitter(){aide=false;pause=false;fermeChoix();S=null;sel=[];titre()}
function attente(f){$('ecran').style.display='flex';$('ecran').innerHTML=`<div class="argile"><h1>Ashes Empires</h1><p>${f}</p></div>`}
