(() => {
  "use strict";
  const games = [
    { id: "snake", title: "Snake", category: "Action", difficulty: "Easy", description: "Eat, grow, and try not to run into yourself. The classics never miss.", instruction: "Arrow keys / WASD · Swipe on touch", best: 0 },
    { id: "2048", title: "2048", category: "Puzzle", difficulty: "Chill", description: "Slide matching tiles together. Can you reach the legendary 2048?", instruction: "Arrow keys / WASD · Swipe on touch", best: 0 },
    { id: "memory", title: "Memory Match", category: "Puzzle", difficulty: "Easy", description: "Flip the cards, find every pair, and keep your moves to a minimum.", instruction: "Tap or click two cards to find a match", best: 0 }
  ];
  const categories = ["All", "Action", "Puzzle"];
  let favorites = new Set(), recent = [], bestScores = {}, activeCategory = "All", favoritesOnly = false;
  let soundOn = false, cleanupGame = null;
  const $ = id => document.getElementById(id);
  const grid = $("gameGrid"), search = $("searchInput"), dialog = $("gameDialog");
  function safeRead(key, fallback) { try { const value = JSON.parse(localStorage.getItem(key)); return value ?? fallback; } catch { return fallback; } }
  function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }
  favorites = new Set(safeRead("pixelPitFavorites", []));
  recent = safeRead("pixelPitRecent", []);
  bestScores = safeRead("pixelPitBest", {});
  games.forEach(game => { game.best = Number(bestScores[game.id]) || 0; });

  function renderCategories() {
    $("categoryFilters").innerHTML = categories.map(c => `<button class="filter-btn ${c === activeCategory ? "active" : ""}" type="button" data-category="${c}" aria-pressed="${c === activeCategory}">${c}</button>`).join("");
  }
  function renderGames() {
    const query = search.value.trim().toLowerCase();
    const filtered = games.filter(g =>
      (activeCategory === "All" || g.category === activeCategory) &&
      (!favoritesOnly || favorites.has(g.id)) &&
      (!query || `${g.title} ${g.category} ${g.difficulty} ${g.description}`.toLowerCase().includes(query))
    );
    $("resultsLabel").textContent = `${filtered.length} GAME${filtered.length === 1 ? "" : "S"}`;
    $("emptyState").hidden = filtered.length !== 0;
    grid.innerHTML = filtered.map(g => `<article class="game-card">
      <div class="card-art ${g.id}"><span class="art-tag">${g.category.toUpperCase()} / ${g.difficulty.toUpperCase()}</span>
        <div class="pixel-visual" aria-hidden="true">${g.id === "snake" ? "▰ ▪ ▰" : g.id === "2048" ? "<span>2</span><span>8</span><span>4</span>" : "✦ ✦ ✦"}</div>
      </div>
      <div class="card-body"><div class="card-topline"><h3 class="card-title">${g.title}</h3>
        <button class="fav-btn ${favorites.has(g.id) ? "is-favorite" : ""}" type="button" data-fav="${g.id}" aria-label="${favorites.has(g.id) ? "Remove" : "Add"} ${g.title} ${favorites.has(g.id) ? "from" : "to"} favorites" aria-pressed="${favorites.has(g.id)}">♥</button></div>
        <p class="card-desc">${g.description}</p>
        <div class="card-bottom"><div class="card-tags"><span>BEST ${g.best || "—"}</span><span>·</span><span>${g.category}</span></div><button class="play-btn" type="button" data-play="${g.id}">PLAY ↗</button></div>
      </div></article>`).join("");
  }
  function renderRecent() {
    const section = $("recentSection"), list = $("recentList");
    section.hidden = !recent.length;
    list.innerHTML = recent.map(id => games.find(g => g.id === id)).filter(Boolean)
      .map(g => `<button class="recent-chip" type="button" data-play="${g.id}"><span>↻</span>${g.title}</button>`).join("");
  }
  renderCategories(); renderGames(); renderRecent();

  $("categoryFilters").addEventListener("click", e => {
    const btn = e.target.closest("[data-category]"); if (!btn) return;
    activeCategory = btn.dataset.category; renderCategories(); renderGames();
  });
  search.addEventListener("input", renderGames);
  $("favoritesOnly").addEventListener("click", e => {
    favoritesOnly = !favoritesOnly;
    e.currentTarget.setAttribute("aria-pressed", String(favoritesOnly));
    renderGames();
  });
  $("clearFilters").addEventListener("click", () => {
    search.value = ""; activeCategory = "All"; favoritesOnly = false;
    $("favoritesOnly").setAttribute("aria-pressed", "false"); renderCategories(); renderGames(); search.focus();
  });
  grid.addEventListener("click", e => {
    const fav = e.target.closest("[data-fav]");
    if (fav) {
      const id = fav.dataset.fav;
      if (favorites.has(id)) favorites.delete(id); else favorites.add(id);
      save("pixelPitFavorites", [...favorites]); renderGames(); return;
    }
    const play = e.target.closest("[data-play]"); if (play) openGame(play.dataset.play);
  });
  $("recentList").addEventListener("click", e => { const play = e.target.closest("[data-play]"); if (play) openGame(play.dataset.play); });

  function openGame(id) {
    const game = games.find(g => g.id === id); if (!game) return;
    if (cleanupGame) cleanupGame();
    $("dialogTitle").textContent = game.title;
    $("dialogCategory").textContent = `${game.category.toUpperCase()} · ${game.difficulty.toUpperCase()}`;
    $("gameInstructions").textContent = game.instruction;
    $("scoreValue").textContent = "0";
    $("gameStatus").textContent = "Ready when you are.";
    $("playArea").innerHTML = "";
    recent = [id, ...recent.filter(item => item !== id)].slice(0, 3); save("pixelPitRecent", recent); renderRecent();
    dialog.showModal();
    startGame(id);
  }
  function setScore(value, gameId) {
    $("scoreValue").textContent = String(value);
    if (value > (Number(bestScores[gameId]) || 0)) {
      bestScores[gameId] = value; save("pixelPitBest", bestScores);
      const game = games.find(g => g.id === gameId); if (game) game.best = value;
      renderGames();
    }
  }
  $("closeDialog").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => { if (cleanupGame) cleanupGame(); cleanupGame = null; });
  $("restartGame").addEventListener("click", () => {
    const id = games.find(g => g.title === $("dialogTitle").textContent)?.id;
    if (id) { if (cleanupGame) cleanupGame(); $("scoreValue").textContent = "0"; $("gameStatus").textContent = "Fresh start!"; startGame(id); }
  });
  document.addEventListener("keydown", e => {
    if (e.key === "/" && !dialog.open && document.activeElement !== search) { e.preventDefault(); search.focus(); }
  });
  $("soundToggle").addEventListener("click", e => {
    soundOn = !soundOn; e.currentTarget.setAttribute("aria-pressed", String(soundOn));
    e.currentTarget.querySelector("span").textContent = soundOn ? "Sound on" : "Sound off";
  });

  const menuToggle = $("menuToggle"), mainNav = $("mainNav");
  menuToggle.addEventListener("click", () => {
    const expanded = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!expanded));
    mainNav.classList.toggle("open", !expanded);
  });
  mainNav.addEventListener("click", e => {
    if (e.target.closest("a")) {
      menuToggle.setAttribute("aria-expanded", "false");
      mainNav.classList.remove("open");
    }
  });

  function startGame(id) {
    if (id === "snake") cleanupGame = playSnake();
    if (id === "2048") cleanupGame = play2048();
    if (id === "memory") cleanupGame = playMemory();
  }

  function playSnake() {
    const area = $("playArea"), canvas = document.createElement("canvas");
    canvas.width = 420; canvas.height = 420; canvas.className = "snake-canvas";
    canvas.setAttribute("aria-label", "Snake game board"); area.appendChild(canvas);
    const ctx = canvas.getContext("2d"), cells = 21, size = 20;
    let snake = [{x:10,y:10},{x:9,y:10},{x:8,y:10}], dir = {x:1,y:0}, queued = {x:1,y:0};
    let food = randomFood(), score = 0, last = 0, accumulator = 0, dead = false, raf;
    function randomFood() {
      let p; do { p = {x:Math.floor(Math.random()*cells),y:Math.floor(Math.random()*cells)}; } while (snake.some(s => s.x === p.x && s.y === p.y)); return p;
    }
    function draw() {
      ctx.fillStyle = "#131d1c"; ctx.fillRect(0,0,420,420);
      ctx.strokeStyle = "#ffffff08";
      for (let i=0;i<=cells;i++) { ctx.beginPath();ctx.moveTo(i*size,0);ctx.lineTo(i*size,420);ctx.stroke();ctx.beginPath();ctx.moveTo(0,i*size);ctx.lineTo(420,i*size);ctx.stroke(); }
      ctx.fillStyle = "#ff5e94"; ctx.fillRect(food.x*size+4,food.y*size+4,12,12);
      snake.forEach((s,i) => { ctx.fillStyle = i===0 ? "#c7f36b" : "#66b99c"; ctx.fillRect(s.x*size+2,s.y*size+2,16,16); });
      if (dead) { ctx.fillStyle="#101116cc";ctx.fillRect(0,0,420,420);ctx.fillStyle="#f2f0e9";ctx.textAlign="center";ctx.font="bold 25px system-ui";ctx.fillText("GAME OVER",210,195);ctx.font="14px system-ui";ctx.fillText("Press Restart to play again",210,224); }
    }
    function turn(x,y) { if (x !== -dir.x || y !== -dir.y) queued={x,y}; }
    function key(e) {
      const keys = {ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]};
      const v=keys[e.key]; if(v && dialog.open) { e.preventDefault();turn(v[0],v[1]); }
    }
    document.addEventListener("keydown",key);
    let touchStart=null;
    function ts(e){const t=e.changedTouches[0];touchStart={x:t.clientX,y:t.clientY};}
    function te(e){if(!touchStart)return;const t=e.changedTouches[0],dx=t.clientX-touchStart.x,dy=t.clientY-touchStart.y;if(Math.max(Math.abs(dx),Math.abs(dy))>18)turn(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):0,Math.abs(dy)>Math.abs(dx)?Math.sign(dy):0);touchStart=null;}
    canvas.addEventListener("touchstart",ts,{passive:true});canvas.addEventListener("touchend",te,{passive:true});
    function step() {
      dir=queued;
      const head={x:snake[0].x+dir.x,y:snake[0].y+dir.y};
      if(head.x<0||head.x>=cells||head.y<0||head.y>=cells||snake.some((s,i)=>i<snake.length-1&&s.x===head.x&&s.y===head.y)){
        dead=true;cancelAnimationFrame(raf);$("gameStatus").textContent=`Game over · Score ${score}`;draw();return;
      }
      snake.unshift(head);
      if(head.x===food.x&&head.y===food.y){score+=10;setScore(score,"snake");food=randomFood();}else snake.pop();
      draw();
    }
    function frame(t){if(!last)last=t;accumulator+=Math.min(t-last,100);last=t;if(accumulator>=125){step();accumulator%=125;}if(!dead)raf=requestAnimationFrame(frame);}
    draw();raf=requestAnimationFrame(frame);
    return ()=>{cancelAnimationFrame(raf);document.removeEventListener("keydown",key);canvas.removeEventListener("touchstart",ts);canvas.removeEventListener("touchend",te);};
  }

  function play2048() {
    const area=$("playArea"), board=document.createElement("div");
    board.className="game2048";board.setAttribute("role","grid");board.setAttribute("aria-label","2048 game board");area.appendChild(board);
    let cells=Array(16).fill(0), score=0, over=false, touch=null;
    function spawn(){const empty=cells.map((v,i)=>v?null:i).filter(v=>v!==null);if(empty.length)cells[empty[Math.floor(Math.random()*empty.length)]]=Math.random()<.9?2:4;}
    function render(){board.innerHTML=cells.map(v=>`<div class="tile" role="gridcell" data-value="${v||0}">${v||""}</div>`).join("");}
    function slide(direction) {
      if(over)return;
      const before=cells.join(",");
      for(let n=0;n<4;n++){
        let indexes;
        if(direction==="left")indexes=[0,1,2,3].map(c=>n*4+c);
        if(direction==="right")indexes=[3,2,1,0].map(c=>n*4+c);
        if(direction==="up")indexes=[0,1,2,3].map(r=>r*4+n);
        if(direction==="down")indexes=[3,2,1,0].map(r=>r*4+n);
        let row=indexes.map(i=>cells[i]).filter(Boolean), merged=[];
        for(let i=0;i<row.length;i++){if(row[i]===row[i+1]){const val=row[i]*2;merged.push(val);score+=val;i++;}else merged.push(row[i]);}
        while(merged.length<4)merged.push(0);
        indexes.forEach((idx,i)=>cells[idx]=merged[i]);
      }
      if(before===cells.join(","))return;
      spawn();setScore(score,"2048");render();
      if(!cells.includes(0)&&!hasMoves()){over=true;$("gameStatus").textContent=`No moves left · Score ${score}`;}
      else if(cells.includes(2048))$("gameStatus").textContent="2048! Keep going for a new high score!";
      else $("gameStatus").textContent="Keep combining those tiles.";
    }
    function hasMoves(){for(let r=0;r<4;r++)for(let c=0;c<4;c++){let i=r*4+c;if(c<3&&cells[i]===cells[i+1]||r<3&&cells[i]===cells[i+4])return true;}return false;}
    function key(e){const map={ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right",ArrowUp:"up",w:"up",ArrowDown:"down",s:"down"};if(map[e.key]&&dialog.open){e.preventDefault();slide(map[e.key]);}}
    document.addEventListener("keydown",key);
    board.addEventListener("touchstart",e=>{const t=e.changedTouches[0];touch={x:t.clientX,y:t.clientY};},{passive:true});
    board.addEventListener("touchend",e=>{if(!touch)return;const t=e.changedTouches[0],dx=t.clientX-touch.x,dy=t.clientY-touch.y;if(Math.max(Math.abs(dx),Math.abs(dy))>20)slide(Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up"));touch=null;},{passive:true});
    spawn();spawn();render();
    return ()=>document.removeEventListener("keydown",key);
  }

  function playMemory() {
    const area=$("playArea"), board=document.createElement("div");board.className="memory-board";area.appendChild(board);
    const icons=["◆","●","▲","★","⬟","✿","☾","✚"];
    let cards=[...icons,...icons].sort(()=>Math.random()-.5), revealed=[], matched=new Set(), moves=0, locked=false, timer;
    function render(){board.innerHTML=cards.map((icon,i)=>`<button class="memory-card ${matched.has(i)?"matched":revealed.includes(i)?"revealed":""}" type="button" data-index="${i}" aria-label="${matched.has(i)||revealed.includes(i)?icon:"Hidden card"}" ${matched.has(i)?"disabled":""}>${matched.has(i)||revealed.includes(i)?icon:"?"}</button>`).join("");}
    function click(e){
      const card=e.target.closest("[data-index]");if(!card||locked)return;
      const index=Number(card.dataset.index);if(revealed.includes(index)||matched.has(index))return;
      revealed.push(index);render();
      if(revealed.length===2){
        moves++;$("gameStatus").textContent=`${moves} move${moves===1?"":"s"} · ${matched.size/2} of 8 pairs found`;
        if(cards[revealed[0]]===cards[revealed[1]]){matched.add(revealed[0]);matched.add(revealed[1]);revealed=[];setScore(Math.max(0,100-moves),"memory");render();if(matched.size===16)$("gameStatus").textContent=`All pairs found in ${moves} moves! Score ${Math.max(0,100-moves)}.`;}
        else{locked=true;timer=setTimeout(()=>{revealed=[];locked=false;render();},750);}
      }
    }
    board.addEventListener("click",click);render();
    return ()=>{clearTimeout(timer);board.removeEventListener("click",click);};
  }
})();
