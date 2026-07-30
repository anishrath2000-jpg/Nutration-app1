const form = document.getElementById('profileForm');
const submitBtn = document.getElementById('submitBtn');
const formError = document.getElementById('formError');

const resultsEmpty = document.getElementById('resultsEmpty');
const resultsLoading = document.getElementById('resultsLoading');
const labelCard = document.getElementById('labelCard');
const resetBtn = document.getElementById('resetBtn');

// Same-origin by default (backend serves this frontend). Change this if you
// host the frontend separately from the backend.
const API_BASE = '';

function showState(state) {
  resultsEmpty.hidden = state !== 'empty';
  resultsLoading.hidden = state !== 'loading';
  labelCard.hidden = state !== 'result';
}

function fillList(ulId, items) {
  const ul = document.getElementById(ulId);
  ul.innerHTML = '';
  (items || []).forEach((item) => {
    const li = document.createElement('li');
    li.textContent = item;
    ul.appendChild(li);
  });
}

function renderResult(data) {
  const rec = data.recommendation || {};
  const macros = rec.macros || {};
  const diet = rec.dietPlan || {};

  document.getElementById('outGreeting').textContent = rec.greetingName || 'You';
  document.getElementById('outCalories').textContent = rec.estimatedCalories || '—';

  document.getElementById('outProtein').textContent = macros.protein || '—';
  document.getElementById('outCarbs').textContent = macros.carbs || '—';
  document.getElementById('outFats').textContent = macros.fats || '—';
  document.getElementById('outFiber').textContent = macros.fiber || '—';
  document.getElementById('outWater').textContent = macros.water || '—';
  document.getElementById('outBmi').textContent = data.bmi ? data.bmi : '—';

  document.getElementById('outSummary').textContent = rec.dailyNutritionSummary || '—';

  document.getElementById('outBreakfast').textContent = diet.breakfast || '—';
  document.getElementById('outLunch').textContent = diet.lunch || '—';
  document.getElementById('outDinner').textContent = diet.dinner || '—';
  document.getElementById('outSnacks').textContent = diet.snacks || '—';

  fillList('outBenefits', rec.healthBenefits);
  fillList('outAvoid', rec.foodsToAvoid);

  document.getElementById('outExercise').textContent = rec.exerciseNote || '—';
  document.getElementById('outDisclaimer').textContent =
    rec.disclaimer || 'This is general nutrition guidance, not medical advice.';

  showState('result');
  labelCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  formError.textContent = '';

  const formData = new FormData(form);
  const profile = Object.fromEntries(formData.entries());

  submitBtn.disabled = true;
  submitBtn.querySelector('.submit-btn__text').textContent = 'Generating…';
  showState('loading');

  try {
    const res = await fetch(`${API_BASE}/api/recommend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || 'Something went wrong. Please try again.');
    }

    renderResult(data);
  } catch (err) {
    console.error(err);
    formError.textContent = err.message || 'Something went wrong. Please try again.';
    showState('empty');
  } finally {
    submitBtn.disabled = false;
    submitBtn.querySelector('.submit-btn__text').textContent = 'Generate my plan';
  }
});

resetBtn.addEventListener('click', () => {
  form.reset();
  showState('empty');
  document.getElementById('intake').scrollIntoView({ behavior: 'smooth', block: 'start' });
});
