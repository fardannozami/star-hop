// What the big sister says. [tags] direct Eleven v4's acting and are never shown on screen.
// {n} = child, {p} = companion. Each group has several takes so she never sounds like a loop.
const L = {
  en: {
    hello: ['[warm, excited big sister] Hi {n}! It\'s me, your big sister! Wanna run with me?'],
    helloDuo: ['[warm, excited big sister] Hi {n}! Hi {p}! Yay, we get to run together!'],
    ready: ['[playful, bright] {n}, put your hands up high... to start!'],
    count: ['[building excitement] Three... two... one... [cheering] go, {n}, go!'],
    run: ['[cheerful, encouraging] Run, {n}, run! Little feet, go go go!', '[playful, giggling] Come on {n}, let\'s run! I\'m right behind you!', '[sing-song] Tippy tap, tippy tap, run run run!'],
    jump: ['[excited] Jump, {n}!', '[playful, bright] Ready... and jump!', '[excited] Big jump! Hop!'],
    side: ['[lively] Step to the side!', '[playful] Oopsie, move over, {n}!'],
    reach: ['[delighted] Balloons! Hands up high, {n}!', '[playful] Reach up! Pop the balloons!'],
    good: ['[proud, delighted] Wow, {n}! What a jump!', '[giggling happily] You did it!', '[amazed] So high! You\'re like a little bunny!', '[proud, warm] That\'s my {n}! So strong!', '[cheering] Yaaay! Amazing!', '[delighted] Good job, sweetie!'],
    oops: ['[gentle, giggling] Oopsie! That\'s okay, keep going!', '[warm, reassuring] It\'s okay, {n}! Try again!', '[playful, soft laugh] Hehe, bonk! You\'re okay!'],
    half: ['[excited] Halfway there, {n}! I can almost see the castle!'],
    near: ['[breathless with excitement] The castle! {n}, look, the castle! Run!'],
    finish: ['[overjoyed, cheering] You made it! {n}, you did it! I\'m so, so proud of you!'],
    again: ['[warm, a little out of breath] Phew! Wanna play again? Hands up!'],
    lost: ['[playful, curious] {n}? Where did you go? Come back in front of the TV!'],
    knees: ['[warm, playful] Take a big step back, {n}, so I can see your knees!'],
    duo: ['[delighted] Look at {n} and {p}! What a team!', '[cheering] Go {n}! Go {p}! Go go go!'],
    duoFinish: ['[overjoyed, cheering] You made it! {n} and {p}, you did it together! Big hug!'],
  },
  id: {
    hello: ['[warm, excited big sister] Hai {n}! Ini Kakak! Kita lari bareng, yuk!'],
    helloDuo: ['[warm, excited big sister] Hai {n}! Hai {p}! Asyik, kita lari sama-sama!'],
    ready: ['[playful, bright] {n}, angkat dua tangan tinggi-tinggi... biar mulai!'],
    count: ['[building excitement] Tiga... dua... satu... [cheering] ayo {n}, lari!'],
    run: ['[cheerful, encouraging] Ayo lari, {n}! Kaki kecilnya, lari lari lari!', '[playful, giggling] Ayo {n}, kita lari! Kakak ada di belakang kamu!', '[sing-song] Tap tap tap, lari lari lari!'],
    jump: ['[excited] Lompat, {n}!', '[playful, bright] Siap-siap... lompat!', '[excited] Lompat yang tinggi! Hop!'],
    side: ['[lively] Geser ke samping!', '[playful] Awas, geser dulu, {n}!'],
    reach: ['[delighted] Ada balon! Angkat tangan, {n}!', '[playful] Raih ke atas! Pecahin balonnya!'],
    good: ['[proud, delighted] Wah, {n}! Lompatannya hebat!', '[giggling happily] Kamu berhasil!', '[amazed] Tinggi banget! Kayak kelinci kecil!', '[proud, warm] Ini baru {n}! Kuat sekali!', '[cheering] Horeee! Keren!', '[delighted] Pinter banget, sayang!'],
    oops: ['[gentle, giggling] Ups! Nggak apa-apa, lanjut lagi!', '[warm, reassuring] Nggak apa-apa, {n}! Coba lagi ya!', '[playful, soft laugh] Hihi, kejedot! Aman kok!'],
    half: ['[excited] Sudah setengah jalan, {n}! Istananya hampir kelihatan!'],
    near: ['[breathless with excitement] Istananya! {n}, lihat, itu istananya! Ayo lari!'],
    finish: ['[overjoyed, cheering] Sampai! {n}, kamu berhasil! Kakak bangga banget sama kamu!'],
    again: ['[warm, a little out of breath] Huh, seru! Mau main lagi? Angkat tangan!'],
    lost: ['[playful, curious] {n}? Kamu di mana? Sini, balik ke depan TV!'],
    knees: ['[warm, playful] Mundur sedikit ya, {n}, biar lututnya kelihatan!'],
    duo: ['[delighted] Lihat {n} dan {p}! Kompak banget!', '[cheering] Ayo {n}! Ayo {p}! Lari lari lari!'],
    duoFinish: ['[overjoyed, cheering] Sampai! {n} dan {p}, kalian berhasil bareng! Peluk dulu!'],
  },
};
export const plain = s => s.replace(/\[[^\]]*\]\s*/g, '').trim();
export function script(lang, name, partner) {
  const clean = s => (s || '').replace(/[\[\]{}<>\/]/g, '').trim().slice(0, 24);
  const n = clean(name), p = clean(partner), out = {};
  for (const [k, takes] of Object.entries(L[lang])) {
    if (!p && /duo/i.test(k)) continue;
    if (p && (k === 'hello' || k === 'finish')) continue;
    out[k] = takes.map(s => s.replaceAll('{n}', n).replaceAll('{p}', p));
  }
  return out;
}
