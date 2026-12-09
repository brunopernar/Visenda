import { describe, expect, it } from "vitest";
import { cityFromPhrase, cityFromText, citySlug, isOnlineOnly, normalizeCity } from "@/lib/cities";
import { canonicalEmail, emailIn, isHosted } from "@/lib/config";

describe("gradovi", () => {
  it("prepoznaje grad u mjestu održavanja, i u padežu i bez dijakritika", () => {
    expect(cityFromText("Dvorana B, Ivana Lučića 5, Zagreb")).toBe("Zagreb");
    expect(cityFromText("Sveučilište u Splitu, FESB")).toBe("Split");
    expect(cityFromText("Klub Kvart, Rijeci")).toBe("Rijeka");
    expect(cityFromText("Gradska knjiznica Varazdin")).toBe("Varaždin");
    expect(cityFromText("Dom kulture, Slavonskom Brodu")).toBe("Slavonski Brod");
    expect(cityFromText("Dvorana B, FSB")).toBeNull();
    expect(cityFromText(null)).toBeNull();
    // Dio druge riječi nije grad.
    expect(cityFromText("Zagrebačka 12")).toBeNull();
  });

  it("u slobodnom tekstu traži grad samo uz prijedlog", () => {
    expect(cityFromPhrase("Radionica će se održati u Osijeku, u dvorani 3.")).toBe("Osijek");
    expect(cityFromPhrase("Natjecanje na Rijeci")).toBe("Rijeka");
    // Obične riječi koje su i imena gradova.
    expect(cityFromPhrase("Rijeka Sava i split screen")).toBeNull();
  });

  it("svodi grad koji vrati AI na jedan oblik", () => {
    expect(normalizeCity("Zagreb")).toBe("Zagreb");
    expect(normalizeCity("  zagreb ")).toBe("Zagreb");
    expect(normalizeCity("Grad Zagreb")).toBe("Zagreb");
    expect(normalizeCity("Rijeci")).toBe("Rijeka");
    expect(normalizeCity("Ivana Lučića 5, Zagreb")).toBe("Zagreb");
    expect(normalizeCity("ljubljana")).toBe("Ljubljana");
    expect(normalizeCity("Online")).toBeNull();
    expect(normalizeCity("nepoznato")).toBeNull();
    expect(normalizeCity("Ulica 5")).toBeNull();
    expect(normalizeCity("")).toBeNull();
    expect(normalizeCity(undefined)).toBeNull();
  });

  it("oblik za adresu stranice", () => {
    expect(citySlug("Slavonski Brod")).toBe("slavonski-brod");
    expect(citySlug("Đakovo")).toBe("dakovo");
    expect(citySlug("Čakovec")).toBe("cakovec");
  });

  it("događaj samo online", () => {
    expect(isOnlineOnly({ location: null, onlineUrl: "https://meet.example" })).toBe(true);
    expect(isOnlineOnly({ location: "Dvorana A", onlineUrl: "https://meet.example" })).toBe(false);
    expect(isOnlineOnly({ location: null, onlineUrl: null })).toBe(false);
  });
});

describe("adrese i hosting", () => {
  it("Gmail ne razlikuje točke, dodatak iza + ni googlemail.com", () => {
    expect(canonicalEmail("Bruno.Pernar9@gmail.com")).toBe("brunopernar9@gmail.com");
    expect(canonicalEmail("brunopernar9+visenda@googlemail.com")).toBe("brunopernar9@gmail.com");
    // Ostale domene ostaju kakve jesu (točka je tamo dio adrese).
    expect(canonicalEmail("ivan.horvat@fsb.unizg.hr")).toBe("ivan.horvat@fsb.unizg.hr");
    expect(emailIn("bruno.pernar9@gmail.com", ["brunopernar9@gmail.com"])).toBe(true);
    expect(emailIn("ivanhorvat@fsb.unizg.hr", ["ivan.horvat@fsb.unizg.hr"])).toBe(false);
  });

  it("hosting se prepoznaje i po AWS Lambdi (novi Netlify ne postavlja uvijek NETLIFY)", () => {
    expect(isHosted({ AWS_LAMBDA_FUNCTION_NAME: "___netlify-server-handler" })).toBe(true);
    expect(isHosted({ NETLIFY: "true" })).toBe(true);
    expect(isHosted({})).toBe(false);
  });
});
