import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const systemsDir = path.resolve(__dirname, '../src/data/systems');

const files = fs.readdirSync(systemsDir).filter((file) => file.endsWith('.json'));

if (files.length === 0) {
  console.error('Ошибка: не найдено ни одного JSON-файла системы в src/data/systems/');
  process.exit(1);
}

let hasErrors = false;
let totalQuestions = 0;

function fail(file, message) {
  console.error(`[${file}] ${message}`);
  hasErrors = true;
}

for (const file of files) {
  const fullPath = path.join(systemsDir, file);
  let data;
  try {
    data = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  } catch (err) {
    fail(file, `Некорректный JSON: ${err.message}`);
    continue;
  }

  for (const field of ['id', 'name', 'tagline', 'edition', 'diceNotation', 'licenseNotice']) {
    if (typeof data[field] !== 'string' || data[field].trim() === '') {
      fail(file, `Поле "${field}" должно быть непустой строкой.`);
    }
  }

  if (
    data.fullExamPerTopic !== undefined &&
    (!Number.isInteger(data.fullExamPerTopic) || data.fullExamPerTopic <= 0)
  ) {
    fail(file, 'Поле "fullExamPerTopic" должно быть целым числом > 0.');
  }

  if (!Array.isArray(data.topics) || data.topics.length === 0) {
    fail(file, 'Массив "topics" должен содержать хотя бы одну тему.');
    continue;
  }

  const topicIds = new Set();
  for (const topic of data.topics) {
    if (typeof topic.id !== 'string' || topic.id.trim() === '') {
      fail(file, 'У темы отсутствует строковый "id".');
    } else if (topicIds.has(topic.id)) {
      fail(file, `Дубликат topic.id: "${topic.id}".`);
    } else {
      topicIds.add(topic.id);
    }
    if (typeof topic.title !== 'string' || topic.title.trim() === '') {
      fail(file, `У темы "${topic.id}" отсутствует "title".`);
    }
    if (typeof topic.description !== 'string' || topic.description.trim() === '') {
      fail(file, `У темы "${topic.id}" отсутствует "description".`);
    }
    if (!['basic', 'intermediate', 'advanced'].includes(topic.tier)) {
      fail(file, `У темы "${topic.id}" некорректный "tier": "${topic.tier}".`);
    }
  }

  if (!Array.isArray(data.verdicts) || data.verdicts.length === 0) {
    fail(file, 'Массив "verdicts" должен быть непустым.');
  } else {
    const hasZeroTier = data.verdicts.some((v) => v.minPercent === 0);
    if (!hasZeroTier) {
      fail(file, 'В "verdicts" должен быть уровень с minPercent: 0.');
    }
    for (const v of data.verdicts) {
      if (typeof v.minPercent !== 'number' || v.minPercent < 0 || v.minPercent > 100) {
        fail(file, `Некорректный minPercent в вердикте: ${v.minPercent}`);
      }
      if (!['pass', 'conditional', 'fail'].includes(v.tone)) {
        fail(file, `Некорректный tone в вердикте: ${v.tone}`);
      }
      for (const f of ['stamp', 'title', 'subtitle']) {
        if (typeof v[f] !== 'string' || v[f].trim() === '') {
          fail(file, `Пустое поле "${f}" в вердикте.`);
        }
      }
    }
  }

  if (!Array.isArray(data.questions) || data.questions.length === 0) {
    fail(file, 'Массив "questions" должен быть непустым.');
    continue;
  }

  const questionIds = new Set();
  const topicQuestionCounts = new Map([...topicIds].map((id) => [id, 0]));
  for (const q of data.questions) {
    if (typeof q.id !== 'string' || q.id.trim() === '') {
      fail(file, 'У вопроса отсутствует строковый "id".');
      continue;
    }
    if (questionIds.has(q.id)) {
      fail(file, `Дубликат question.id: "${q.id}".`);
    }
    questionIds.add(q.id);

    if (!topicIds.has(q.topicId)) {
      fail(file, `Вопрос "${q.id}" ссылается на неизвестный topicId "${q.topicId}".`);
    } else {
      topicQuestionCounts.set(q.topicId, (topicQuestionCounts.get(q.topicId) ?? 0) + 1);
    }
    if (
      q.difficulty !== undefined &&
      !['basic', 'intermediate', 'advanced'].includes(q.difficulty)
    ) {
      fail(file, `Вопрос "${q.id}" имеет некорректный difficulty "${q.difficulty}".`);
    }
    for (const f of ['scenario', 'question', 'explanation', 'ruleRef']) {
      if (typeof q[f] !== 'string' || q[f].trim() === '') {
        fail(file, `Вопрос "${q.id}": поле "${f}" должно быть непустой строкой.`);
      }
    }
    if (!Array.isArray(q.options) || q.options.length !== 4) {
      fail(file, `Вопрос "${q.id}": "options" должен содержать ровно 4 варианта.`);
    } else {
      q.options.forEach((opt, idx) => {
        if (typeof opt !== 'string' || opt.trim() === '') {
          fail(file, `Вопрос "${q.id}": вариант #${idx} пустой.`);
        }
      });
    }
    if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3) {
      fail(file, `Вопрос "${q.id}": "correctIndex" должен быть целым числом от 0 до 3.`);
    }
    totalQuestions += 1;
  }

  for (const [topicId, count] of topicQuestionCounts.entries()) {
    if (count === 0) {
      fail(file, `Раздел "${topicId}" не содержит ни одного вопроса.`);
    }
  }

  console.log(`OK: ${file} — тем: ${data.topics.length}, вопросов: ${data.questions.length}`);
}

if (hasErrors) {
  process.exit(1);
}

console.log(`Валидация пройдена успешно. Всего систем: ${files.length}, всего вопросов: ${totalQuestions}.`);
