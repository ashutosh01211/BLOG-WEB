// script.js
const POSTS_JSON = 'posts.json';
const postsListEl = document.getElementById('posts-list');
const postViewEl = document.getElementById('post-view');
const searchInput = document.getElementById('search');
const tagNav = document.getElementById('tag-nav');
const yearEl = document.getElementById('year');

let posts = [];
let activeTag = null;

// helpers
function formatDate(iso){
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, {year:'numeric',month:'short',day:'numeric'});
}
function estimateReadTime(html){
  // naive estimate: 200 words / min
  const text = html.replace(/<[^>]*>/g,'');
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200)) + ' min read';
}

function createCard(post){
  const a = document.createElement('a');
  a.href = `#post/${post.slug}`;
  a.className = 'card';
  a.innerHTML = `
    <h2>${post.title}</h2>
    <p class="excerpt">${post.description || ''}</p>
    <div class="meta">
      <time>${formatDate(post.date)}</time>
      <span>•</span>
      <span>${estimateReadTime(post.content)}</span>
    </div>
  `;
  return a;
}

function renderPosts(filterText = ''){
  postsListEl.innerHTML = '';
  const query = filterText.trim().toLowerCase();

  const filtered = posts.filter(p=>{
    if(activeTag && !p.tags.includes(activeTag)) return false;
    if(!query) return true;
    return (p.title + ' ' + (p.description||'') + ' ' + p.tags.join(' ')).toLowerCase().includes(query);
  });

  if(filtered.length === 0){
    postsListEl.innerHTML = '<p style="grid-column:1/-1;color:var(--muted)">No posts found.</p>';
    return;
  }

  for(const p of filtered){
    postsListEl.appendChild(createCard(p));
  }
}

function renderTags(){
  // build unique tags
  const tags = Array.from(new Set(posts.flatMap(p=>p.tags||[])));
  tagNav.innerHTML = '';

  const allBtn = document.createElement('button');
  allBtn.className = 'tag' + (activeTag? '' : ' active');
  allBtn.textContent = 'All';
  allBtn.onclick = () => { activeTag = null; renderTags(); renderPosts(searchInput.value); };
  tagNav.appendChild(allBtn);

  tags.forEach(t=>{
    const btn = document.createElement('button');
    btn.className = 'tag' + (t===activeTag ? ' active' : '');
    btn.textContent = t;
    btn.onclick = () => { activeTag = (t===activeTag ? null : t); renderTags(); renderPosts(searchInput.value); };
    tagNav.appendChild(btn);
  });
}

function openPostBySlug(slug){
  const post = posts.find(p=>p.slug === slug);
  if(!post) return showList();
  document.getElementById('posts-list').classList.add('hidden');
  postViewEl.classList.remove('hidden');

  document.getElementById('post-title').textContent = post.title;
  document.getElementById('post-date').textContent = formatDate(post.date);
  document.getElementById('post-readtime').textContent = estimateReadTime(post.content);
  document.getElementById('post-content').innerHTML = post.content;
  const tagsWrap = document.getElementById('post-tags');
  tagsWrap.innerHTML = '';
  (post.tags||[]).forEach(t=>{
    const b = document.createElement('button');
    b.className = 'tag';
    b.textContent = t;
    b.onclick = ()=>{ activeTag = t; renderTags(); renderPosts(searchInput.value); showList(); };
    tagsWrap.appendChild(b);
  });
}

function showList(){
  postViewEl.classList.add('hidden');
  document.getElementById('posts-list').classList.remove('hidden');
  location.hash = ''; // clear hash
}

// hash routing
function handleHash(){
  const hash = location.hash.slice(1);
  if(hash.startsWith('post/')){
    const slug = hash.replace('post/','');
    openPostBySlug(slug);
  } else if(hash.startsWith('search/')) {
    const q = decodeURIComponent(hash.replace('search/',''));
    searchInput.value = q;
    renderPosts(q);
    showList();
  } else {
    showList();
  }
}

// load posts
async function loadPosts(){
  try{
    const res = await fetch(POSTS_JSON);
    posts = await res.json();

    // ensure posts sorted by date desc
    posts.sort((a,b)=> new Date(b.date) - new Date(a.date));
    renderTags();
    renderPosts();
    handleHash();
  }catch(err){
    console.error('Failed to load posts', err);
    postsListEl.innerHTML = '<p style="grid-column:1/-1;color:var(--muted)">Failed to load posts.</p>';
  }
}

// search input
searchInput.addEventListener('input', e=>{
  renderPosts(e.target.value);
  location.hash = e.target.value ? `search/${encodeURIComponent(e.target.value)}` : '';
});

// back button
document.getElementById('back-to-list').addEventListener('click', (e)=>{
  e.preventDefault();
  showList();
});

window.addEventListener('hashchange', handleHash);

// fill year
yearEl.textContent = new Date().getFullYear();

// start
loadPosts();
