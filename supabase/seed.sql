-- Seed: public-domain Spanish hymns (19th-century translations).
-- Songs are owned by the first registered user so they can be edited in the app.
-- Safe to re-run: skips titles that already exist.

with owner as (
  select id from auth.users order by created_at asc limit 1
),
seed(title, artist, key, capo, tempo, tags, content) as (
  values
  (
    'Castillo fuerte es nuestro Dios',
    'Martín Lutero · trad. Juan B. Cabrera',
    'C', 0, 80,
    array['himno','adoración','español'],
$$# Verso 1
[C]Castillo fuerte es nuestro [G]Dios,
de[C]fensa y buen es[G]cudo;
con [C]su poder nos libra[G]rá
en [C]este trance a[G]gu[C]do.
Con [Am]furia y con a[Em]fán
a[F]cósanos Sa[C]tán;
por [G]armas deja [C]ver
as[G]tucia y gran po[C]der;
cual [F]él no hay en la [G]tie[C]rra.

# Verso 2
[C]Nuestro valor es nada a[G]quí,
con [C]él todo es per[G]dido;
mas [C]por nosotros pugna[G]rá
de [C]Dios el esco[G]gi[C]do.
¿Sa[Am]béis quién es? Je[Em]sús,
el [F]que venció en la [C]cruz,
Se[G]ñor de Saba[C]oth,
y [G]pues él solo es [C]Dios,
él [F]triunfa en la ba[G]ta[C]lla.$$
  ),
  (
    'Santo, Santo, Santo',
    'Reginald Heber · trad. Juan B. Cabrera',
    'D', 0, 76,
    array['himno','adoración','trinidad','español'],
$$# Verso 1
[D]Santo, Santo, [A]Santo, Se[D]ñor omnipo[A]tente,
[D]siempre el labio [G]mío lo[D]ores te da[A]rá;
[D]Santo, Santo, [A]Santo, te a[D]doro reve[A]rente,
[D]Dios en tres per[G]sonas, ben[D]dita Trini[A]da[D]d.

# Verso 2
[D]Santo, Santo, [A]Santo, en [D]numeroso [A]coro,
[D]santos esco[G]gidos te a[D]doran sin ce[A]sar,
[D]de alegría [A]llenos, y sus co[D]ronas de [A]oro
[D]rinden ante el [G]trono y el cris[D]talino [A]ma[D]r.

# Verso 3
[D]Santo, Santo, [A]Santo, la [D]gloria de tu [A]nombre
[D]vemos en tus [G]obras, en [D]cielo, tierra y [A]mar;
[D]Santo, Santo, [A]Santo, te ado[D]rará todo [A]hombre,
[D]Dios en tres per[G]sonas, ben[D]dita Trini[A]da[D]d.$$
  ),
  (
    'Tal como soy',
    'Charlotte Elliott · trad. Tomás M. Westrup',
    'G', 0, 72,
    array['himno','invitación','español'],
$$# Verso 1
[G]Tal como soy, sin [C]más de[G]cir,
que a [D]otro yo no [G]puedo [D]ir,
y [G]tú me invitas a ve[C]nir,
ben[G]dito [D]Cristo, [G]heme a[C]quí.

# Verso 2
[G]Tal como soy, sin [C]demo[G]rar,
del [D]mal querién[G]dome li[D]brar,
tú [G]solo puedes perdo[C]nar,
ben[G]dito [D]Cristo, [G]heme a[C]quí.

# Verso 3
[G]Tal como soy, en [C]afli[G]ción,
ex[D]puesto a muerte y [G]perdi[D]ción,
bus[G]cando vida y per[C]dón,
ben[G]dito [D]Cristo, [G]heme a[C]quí.$$
  ),
  (
    'Oh, qué amigo nos es Cristo',
    'Joseph M. Scriven · trad. Leandro Garza Mora',
    'F', 0, 84,
    array['himno','oración','español'],
$$# Verso 1
[F]Oh, qué amigo nos es [Bb]Cristo,
[F]él llevó nuestro do[C]lor,
[F]y nos manda que lle[Bb]vemos
[F]todo a Dios en [C]ora[F]ción.
¿Vive el [C]hombre despro[F]visto
de paz, [Bb]gozo y santo a[C]mor?
Esto es [F]porque no lle[Bb]vamos
[F]todo a Dios en [C]ora[F]ción.

# Verso 2
¿[F]Vives débil y car[Bb]gado
[F]de cuidados y te[C]mor?
[F]A Jesús, refugio e[Bb]terno,
[F]dile todo en [C]ora[F]ción.
¿Te des[C]precian tus a[F]migos?
Cuénta[Bb]selo en ora[C]ción;
en sus [F]brazos de amor [Bb]tierno
[F]paz tendrá tu [C]cora[F]zón.$$
  )
)
insert into public.songs (title, artist, key, capo, tempo, tags, content, is_public, created_by)
select s.title, s.artist, s.key, s.capo, s.tempo, s.tags, s.content, true, (select id from owner)
from seed s
where not exists (select 1 from public.songs p where p.title = s.title);
