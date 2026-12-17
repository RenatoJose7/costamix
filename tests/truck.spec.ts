import {expect,test} from '@playwright/test'

test('a betoneira sai pela esquerda antes de a galeria cobri-la e retorna ao inverter a rolagem',async({page})=>{
  await page.goto('/')
  await expect(page.getByRole('button',{name:'Girar caminhão para a direita'})).toBeVisible({timeout:15000})
  const stage=page.locator('canvas')
  const end=await page.evaluate(()=>document.querySelector('#servicos')!.getBoundingClientRect().top+scrollY)
  const scroll=async(ratio:number)=>page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),end*ratio)
  const right=()=>stage.evaluate(el=>el.getBoundingClientRect().right)
  await scroll(1)
  await expect.poll(right).toBeGreaterThan(100)
  await scroll(1.235)
  await expect.poll(right,{timeout:2400}).toBeLessThan(1)
  await scroll(1)
  await expect.poll(right).toBeGreaterThan(100)
})
