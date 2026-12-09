import { expect, test } from "@playwright/test";
import { future, ORG, sendMail } from "./helpers";

/** Grad: čita se iz maila (bez AI-ja: iz mjesta ili izraza "u Splitu"), filtrira feed i API. */

test("filtar po gradu: grad iz maila, izbor u kalendaru zajednice i u API-ju", async ({ page, request }, info) => {
  const p = info.project.name;
  const split = `Radionica robotike Split ${p}`;
  const osijek = `Predavanje o energiji Osijek ${p}`;
  const mails: [string, string][] = [
    [split, `${split} održat će se ${future(12).hr} u 17:00 u Splitu, dvorana A.`],
    [osijek, `${osijek} održat će se ${future(13).hr} u 18:00.\nMjesto: Gradska knjižnica, Osijek`],
  ];
  for (const [subject, text] of mails) {
    const res = await sendMail(request, { from: `Referada <referada@${ORG.domain}>`, subject, text });
    expect(await res.json()).toMatchObject({ status: "published" });
  }

  await page.goto(`/z/${ORG.slug}`);
  const cities = page.getByRole("group", { name: "Grad" });
  await cities.getByRole("link", { name: /Split/ }).click();
  await expect(page).toHaveURL(/grad=split/);
  await expect(page.getByRole("button", { name: new RegExp(split) }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: new RegExp(osijek) })).toHaveCount(0);
  await page.getByRole("group", { name: "Grad" }).getByRole("link", { name: "Svi gradovi" }).click();
  await expect(page.getByRole("button", { name: new RegExp(osijek) }).first()).toBeVisible();

  const api = await request.get(`/api/v1/zajednice/${ORG.slug}/stavke?grad=osijek`);
  const body = (await api.json()) as { stavke: { naslov: string; grad: string | null }[] };
  expect(body.stavke.map((s) => s.naslov)).toContain(osijek);
  expect(body.stavke.every((s) => s.grad === "Osijek")).toBe(true);
});
