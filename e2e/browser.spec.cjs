const {test,expect}=require('@playwright/test');
const {mkdirSync}=require('node:fs');
const base='http://127.0.0.1:3000';
mkdirSync('artifacts',{recursive:true});

test('dashboard supports creating and editing tasks',async({page})=>{
  await page.setViewportSize({width:1440,height:1000});
  await page.goto(base);
  await expect(page.locator('#total')).toHaveText('7');
  await page.screenshot({path:'artifacts/opsboard.png',fullPage:true});
  await page.getByRole('button',{name:'New task'}).click();
  await page.getByLabel('Task title').fill('Portfolio browser test');
  await page.getByLabel('Owner').fill('Taylor');
  await page.getByRole('button',{name:'Save task'}).click();
  const card=page.locator('.task').filter({hasText:'Portfolio browser test'});
  await expect(card).toBeVisible();
  await card.getByRole('button',{name:'Edit'}).click();
  await page.getByLabel('Status').selectOption('done');
  await page.getByRole('button',{name:'Save task'}).click();
  await expect(page.locator('.column').last().getByText('Portfolio browser test')).toBeVisible();
  page.once('dialog',dialog=>dialog.accept());
  await card.getByRole('button',{name:'Delete'}).click();
  await expect(card).toHaveCount(0);
});
test('FlowLab adjusts results, exports and fits mobile',async({page})=>{
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.setViewportSize({width:1440,height:1000});
  await page.goto(base+'/lab/');
  await expect(page.locator('#throughput')).toHaveText('95 / 96');
  await page.screenshot({path:'artifacts/flowlab.png',fullPage:true});
  await page.locator('#saving').fill('0');
  await page.locator('#proposed').fill('2');
  await expect(page.locator('#headline')).toHaveText('Same completion count');
  const downloadPromise=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export report'}).click();
  const download=await downloadPromise;expect(download.suggestedFilename()).toBe('flowlab-experiment.json');
  await page.getByRole('button',{name:'Reset'}).click();
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:'artifacts/flowlab-mobile.png',fullPage:true});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  expect(errors).toEqual([]);
});

test('appearance persists across reloads',async({page})=>{
  await page.goto(base);
  await page.getByRole('button',{name:'Switch to light mode'}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  await page.screenshot({path:'artifacts/opsboard-light.png',fullPage:true});
});
test('FlowLab presets update experiment inputs',async({page})=>{
  await page.goto(base+'/lab/');
  await page.locator('#preset').selectOption('orders');
  await expect(page.locator('#arrival')).toHaveValue('24');
  await expect(page.locator('#service')).toHaveValue('8');
  await page.getByRole('button',{name:'Reset'}).click();
  await expect(page.locator('#preset')).toHaveValue('support');
  await expect(page.locator('#arrival')).toHaveValue('12');
});
