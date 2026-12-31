// 状態管理
let tasks = JSON.parse(localStorage.getItem('myTasks')) || [];
let currentInputType = 'must'; // 'must' または 'want'
let currentTab = 'must';       // 'must', 'want', 'done'

// 初期表示
renderTasks();
setInputType('must');

// 入力する種別を切り替える（「やらなきゃ」or「やりたい」）
function setInputType(type) {
  currentInputType = type;
  document.getElementById('select-must').classList.toggle('active', type === 'must');
  document.getElementById('select-want').classList.toggle('active', type === 'want');
  
  // 「追加する」ボタンの色も一緒に切り替える
  const addBtn = document.querySelector('.add-btn');
  addBtn.classList.toggle('must-mode', type === 'must');

  // 「やりたい」の時は期限入力欄を隠す
  const dateInput = document.getElementById('date-input');
  dateInput.style.display = type === 'must' ? 'block' : 'none';
}

// 表示するタブを切り替える(やりたい→やらなきゃの順にした場合)
function switchTab(tab) {
  currentTab = tab;
  const buttons = document.querySelectorAll('.tab-btn');
  buttons[0].classList.toggle('active', tab === 'want');
  buttons[1].classList.toggle('active', tab === 'must');
  buttons[2].classList.toggle('active', tab === 'done');
  renderTasks();
}

// タスクを追加する
function addTask() {
  const input = document.getElementById('task-input');
  const dateInput = document.getElementById('date-input');
  const title = input.value.trim();

  if (!title) return; // 空なら何もしない

  const newTask = {
    id: Date.now(),
    title: title,
    type: currentInputType,
    date: currentInputType === 'must' ? dateInput.value : '',
    done: false,
    doneDate: ''
  };

  tasks.push(newTask);
  saveAndRender();

  // 入力欄をリセット
  input.value = '';
  dateInput.value = '';
}

// タスクの完了/未完了を切り替える
function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (task) {
    task.done = !task.done;
    if (task.done) {
      const today = new Date();
      task.doneDate = `${today.getFullYear()}/${today.getMonth() + 1}/${today.getDate()}`;
    } else {
      task.doneDate = '';
    }
    saveAndRender();
  }
}

// タスクを削除する
function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveAndRender();
}

// データをブラウザに保存して再描画する
function saveAndRender() {
  localStorage.setItem('myTasks', JSON.stringify(tasks));
  renderTasks();
}

// 画面を描画する
function renderTasks() {
  const list = document.getElementById('task-list');
  list.innerHTML = '';

  // 進捗率の計算
  // 「やりたいこと」の進捗率を計算
  const wantTasks = tasks.filter(t => t.type === 'want');
  const wantDone = wantTasks.filter(t => t.done).length;
  const wantPercent = wantTasks.length === 0 ? 0 : Math.round((wantDone / wantTasks.length) * 100);

  document.getElementById('want-percent').textContent = `${wantPercent}%`;
  document.getElementById('want-count').textContent = `${wantDone} / ${wantTasks.length} タスク`;
  document.getElementById('want-circle').style.background =
    `conic-gradient(#ec979f ${wantPercent}%, #f6dce0 ${wantPercent}%)`;

  // 「やらなきゃ」の進捗率を計算
  const mustTasks = tasks.filter(t => t.type === 'must');
  const mustDone = mustTasks.filter(t => t.done).length;
  const mustPercent = mustTasks.length === 0 ? 0 : Math.round((mustDone / mustTasks.length) * 100);

  document.getElementById('must-percent').textContent = `${mustPercent}%`;
  document.getElementById('must-count').textContent = `${mustDone} / ${mustTasks.length} タスク`;
  document.getElementById('must-circle').style.background =
    `conic-gradient(#9b8fd9 ${mustPercent}%, #e2dcf5 ${mustPercent}%)`;

  // 今のタブに合うタスクだけ絞り込む
  let filteredTasks = [];
  if (currentTab === 'done') {
    filteredTasks = tasks.filter(t => t.done);
  } else {
    filteredTasks = tasks.filter(t => !t.done && t.type === currentTab);
  }

  // 「やらなきゃ」タブのときは、期限が近い順に自動で並べ替える
  if (currentTab === 'must') {
    filteredTasks.sort((a, b) => {
      if (!a.date && !b.date) return 0; // 両方期限なしならそのまま
      if (!a.date) return 1;            // 期限なしは一番下へ
      if (!b.date) return -1;
      return new Date(a.date) - new Date(b.date); // 日付が早い順
    });
  }

  // 今日の0時0分を用意（残り日数を正確に計算するため）
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // リストを作成
  filteredTasks.forEach(task => {
    const li = document.createElement('li');
    li.className = 'task-item';

    let dateText = '';
    if (currentTab === 'done') {
      dateText = `達成日: ${task.doneDate}`;
    } else if (task.date) {
      // 残り日数を計算
      const targetDate = new Date(task.date);
      targetDate.setHours(0, 0, 0, 0);
      const diffDays = Math.round((targetDate - today) / (1000 * 60 * 60 * 24));

      let remainText = '';
      if (diffDays > 0) {
        remainText = `<span class="remain-text">（あと${diffDays}日！）</span>`;
      } else if (diffDays === 0) {
        remainText = `<span class="remain-text">（今日まで！）</span>`;
      } else {
        remainText = `<span class="remain-text">（${Math.abs(diffDays)}日過ぎています）</span>`;
      }
      dateText = `期限: ${task.date} ${remainText}`;
    }

    li.innerHTML = `
      <div class="task-info">
        <input type="checkbox" ${task.done ? 'checked' : ''} onchange="toggleTask(${task.id})">
        <div>
          <div class="task-title">${task.title}</div>
          ${dateText ? `<div class="task-date">${dateText}</div>` : ''}
        </div>
      </div>
      <button class="delete-btn" onclick="deleteTask(${task.id})">×</button>
    `;
    list.appendChild(li);
  });
}