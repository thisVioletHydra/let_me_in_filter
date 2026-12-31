import { chromium } from 'playwright-core';
import { createServer } from 'vite';

import assert from 'node:assert/strict';
import process from 'node:process';
import test from 'node:test';

const server = await createServer({ server: { host: '127.0.0.1', port: 0, strictPort: false, forwardConsole: false }, logLevel: 'error' });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });

test.before(async () => { await server.listen(); });
test.after(async () => {
  await browser.close();
  await server.close();
});

test('rule inspector clearly states scope and keeps visibility, effects, conditions and delete confirmation functional', async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: 'ru-RU', reducedMotion: 'reduce', serviceWorkers: 'block' });
  try {
    await page.goto(server.resolvedUrls!.local[0]! + 'home');
    await page.getByRole('button', { name: 'Меню', exact: true }).click();
    await page.getByRole('button', { name: 'Редактор-конструктор' }).click();
    const inspector = page.getByRole('complementary', { name: 'Свойства правила' });
    await inspector.waitFor();
    await inspector.getByRole('heading', { name: '3. Настрой отображение' }).waitFor();
    assert.ok(await inspector.getByRole('region', { name: 'Что изменится' }).innerText());
    const show = inspector.getByRole('button', { name: 'Показывать', exact: true });
    const hide = inspector.getByRole('button', { name: 'Скрывать', exact: true });
    await hide.click();
    assert.equal(await hide.getAttribute('aria-pressed'), 'true');
    await show.click();
    assert.equal(await show.getAttribute('aria-pressed'), 'true');
    const conditionTab = inspector.getByRole('button', { name: 'Условия', exact: true });
    await conditionTab.click();
    const source = inspector.getByRole('textbox', { name: 'Условия правила в синтаксисе PoE 2' });
    const old = await source.inputValue();
    await inspector.getByLabel('Параметр условия').selectOption('AreaLevel');
    await inspector.getByLabel('Оператор').selectOption('>=');
    await inspector.getByLabel('Число').fill('73');
    await inspector.getByRole('button', { name: 'Добавить условие' }).click();
    assert.ok((await source.inputValue()).includes('AreaLevel >= 73'));
    await source.fill(old);
    await conditionTab.focus();
    await inspector.getByRole('button', { name: 'Эффекты', exact: true }).click();
    await inspector.getByRole('heading', { name: 'Эффекты при выпадении' }).waitFor();
    const beam = inspector.getByLabel('Луч', { exact: true });
    await beam.selectOption('Red');
    assert.equal(await beam.inputValue(), 'Red');
    await inspector.getByRole('button', { name: 'Основное', exact: true }).click();
    const size = inspector.getByRole('slider', { name: 'Размер подписи' });
    await size.fill('40');
    assert.equal(await size.inputValue(), '40');
    await inspector.getByRole('button', { name: 'Цвет и прозрачность: Текст' }).click();
    const color = inspector.locator('.color-popover:popover-open');
    await color.waitFor();
    await color.getByRole('button', { name: 'Закрыть настройки цвета' }).click();
    const simulator = inspector.getByRole('region', { name: 'Проверка видимости' });
    assert.match(await simulator.innerText(), /Симуляция текущего черновика/u);
    await simulator.getByRole('slider', { name: 'Уровень зоны для проверки' }).fill('30');
    assert.equal(await simulator.getByRole('slider', { name: 'Уровень зоны для проверки' }).inputValue(), '30');
    await inspector.locator('.inspector-actions summary').click();
    await inspector.getByRole('button', { name: 'Удалить' }).click();
    const confirm = page.getByRole('dialog', { name: /Удалить выбранное правило/u });
    await confirm.waitFor();
    await confirm.getByRole('button', { name: 'Отмена' }).click();
    await confirm.waitFor({ state: 'hidden' });
    assert.ok(await inspector.isVisible());
  } finally {
    await page.close();
  }
});
