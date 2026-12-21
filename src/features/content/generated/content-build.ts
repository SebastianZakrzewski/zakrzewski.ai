// wygenerowano przez scripts/build-content.mjs — nie edytuj ręcznie
import type { ValidatedPublishedPost } from '../post-schema.ts'
import type { TocEntry } from '../extract-mdx-headings.ts'

export const publicPosts = [
  {
    "status": "published",
    "slug": "ile-kosztuje-jedna-odpowiedz-ai",
    "title": "Ile kosztuje jedna odpowiedź AI?",
    "lead": "Przykładowy rachunek z 19 grudnia 2026 r. — stawki USD z cennika API, przeliczenie na PLN i koszt jednej obsługi sprawy w trzech turach rozmowy.",
    "author": "sebastian-zakrzewski",
    "category": "business",
    "format": "analysis",
    "tags": [
      "koszt",
      "tokeny",
      "wdrożenie"
    ],
    "publishedAt": "2026-12-19",
    "cover": {
      "file": "okladka.webp",
      "alt": "Ilustracja redakcyjna góry lodowej na granatowym oceanie: nad linią wody unosi się biała rzeźbiarska chmurka rozmowy z trzema kropkami, a pod powierzchnią półprzezroczysty kryształ lodu odsłania cztery piętra korytarzy serwerowych w ciepłym świetle.",
      "coverCrop": "50% 50%",
      "rights": "Grafika okładki (ilustracja redakcyjna góry lodowej): Sebastian Zakrzewski, zakrzewski.ai — pełne prawa."
    },
    "sources": [
      {
        "title": "OpenAI API pricing (stan na grudzień 2026)",
        "url": "https://openai.com/api/pricing/"
      }
    ],
    "file": "content/posts/ile-kosztuje-jedna-odpowiedz-ai/index.mdx"
  },
  {
    "status": "published",
    "slug": "kiedy-chatbot-staje-sie-agentem",
    "title": "Kiedy chatbot staje się agentem?",
    "lead": "Plan eksperymentu: sprawdzę, czy asystent z dostępem do fikcyjnego kalendarza naprawdę weryfikuje wolny termin, zamiast zgadywać na podstawie brzmienia pytania.",
    "author": "sebastian-zakrzewski",
    "category": "ai",
    "format": "experiment",
    "series": "laboratory",
    "tags": [
      "agenci",
      "kalendarz",
      "narzędzia"
    ],
    "publishedAt": "2026-12-18",
    "cover": {
      "file": "okladka.png",
      "alt": "Ciemnoniebieski gradient, po prawej siatka jasnoniebieskich prostokątów jak widok kalendarza, po lewej pionowe kreski — okładka planu eksperymentu.",
      "coverCrop": "62% 45%",
      "rights": "Ilustracja okładki: Sebastian Zakrzewski, materiał własny zakrzewski.ai, pełne prawa majątkowe."
    },
    "sources": [],
    "experiment": {
      "stage": "plan",
      "question": "Czy model z narzędziem kalendarza sprawdza rzeczywistą dostępność, gdy użytkownik pyta o „wolny termin w przyszłym tygodniu”?"
    },
    "file": "content/posts/kiedy-chatbot-staje-sie-agentem/index.mdx"
  },
  {
    "status": "published",
    "slug": "czy-maszyna-wie-co-mowi",
    "title": "Czy maszyna wie, co mówi?",
    "lead": "Dwa warianty tego samego żartu pokazują, że model może „dowieźć” punkt, nawet gdy nie rozumie gry słów — i że bez sprawdzenia źródeł łatwo wziąć błyskotliwą frazę za dowód rozumienia.",
    "author": "sebastian-zakrzewski",
    "category": "ai",
    "format": "explainer",
    "tags": [
      "humor",
      "język",
      "weryfikacja"
    ],
    "publishedAt": "2026-12-17",
    "cover": {
      "file": "okladka.png",
      "alt": "Jasnoniebieskie tło, u góry dwa białe prostokąty obok siebie, pod nimi poziomy niebieski pasek, u dołu ciemnoniebieski pas — okładka o dwóch wariantach żartu.",
      "coverCrop": "50% 22%",
      "rights": "Grafika okładki: Sebastian Zakrzewski, zakrzewski.ai — pełne prawa; prosty układ wektorowo-rastrowy bez zdjęć stockowych."
    },
    "sources": [
      {
        "title": "On the Dangers of Stochastic Parrots (Bender i in., 2021)",
        "url": "https://dl.acm.org/doi/10.1145/3442188.3445922"
      },
      {
        "title": "GPT-4 Technical Report (OpenAI, 2023)",
        "url": "https://arxiv.org/abs/2303.08774"
      }
    ],
    "file": "content/posts/czy-maszyna-wie-co-mowi/index.mdx"
  }
] as ValidatedPublishedPost[]

export const readingMinutesBySlug = {
  "ile-kosztuje-jedna-odpowiedz-ai": 2,
  "kiedy-chatbot-staje-sie-agentem": 2,
  "czy-maszyna-wie-co-mowi": 2
} as Record<string, number>

export const tableOfContentsBySlug = {
  "ile-kosztuje-jedna-odpowiedz-ai": [
    {
      "level": 2,
      "text": "Założenia rachunku (2026-12-19)",
      "id": "zalozenia-rachunku-2026-12-19"
    },
    {
      "level": 3,
      "text": "Stawki USD (cennik API, za 1 mln tokenów)",
      "id": "stawki-usd-cennik-api-za-1-mln-tokenow"
    },
    {
      "level": 3,
      "text": "Przeliczenie na PLN",
      "id": "przeliczenie-na-pln"
    },
    {
      "level": 2,
      "text": "Zużycie w jednej sprawie",
      "id": "zuzycie-w-jednej-sprawie"
    },
    {
      "level": 2,
      "text": "Obliczenie",
      "id": "obliczenie"
    },
    {
      "level": 2,
      "text": "Co ten wynik nie zawiera",
      "id": "co-ten-wynik-nie-zawiera"
    },
    {
      "level": 2,
      "text": "Jak użyć tego w firmie",
      "id": "jak-uzyc-tego-w-firmie"
    }
  ],
  "kiedy-chatbot-staje-sie-agentem": [
    {
      "level": 2,
      "text": "Pytanie badawcze",
      "id": "pytanie-badawcze"
    },
    {
      "level": 2,
      "text": "Metoda",
      "id": "metoda"
    },
    {
      "level": 3,
      "text": "Warunki prób",
      "id": "warunki-prob"
    },
    {
      "level": 3,
      "text": "Kryterium sukcesu",
      "id": "kryterium-sukcesu"
    },
    {
      "level": 2,
      "text": "Jak to sprawdzę?",
      "id": "jak-to-sprawdze"
    },
    {
      "level": 2,
      "text": "Granice",
      "id": "granice"
    }
  ],
  "czy-maszyna-wie-co-mowi": [
    {
      "level": 2,
      "text": "Po co dwa warianty",
      "id": "po-co-dwa-warianty"
    },
    {
      "level": 2,
      "text": "Wariant 1 — klasyczny (z punchline)",
      "id": "wariant-1-klasyczny-z-punchline"
    },
    {
      "level": 2,
      "text": "Wariant 2 — zmodyfikowany (bez puenty)",
      "id": "wariant-2-zmodyfikowany-bez-puenty"
    },
    {
      "level": 2,
      "text": "Co sprawdzić w produkcie",
      "id": "co-sprawdzic-w-produkcie"
    },
    {
      "level": 2,
      "text": "Wniosek",
      "id": "wniosek"
    }
  ]
} as Record<string, TocEntry[]>

export const searchIndexPublicPath = '/search/index.d0998a3753d4.json'

export const searchIndexHash = 'd0998a3753d4'
