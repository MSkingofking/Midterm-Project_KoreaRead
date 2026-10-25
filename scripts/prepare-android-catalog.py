"""Validate and bundle the offline prototype assets. Run from the repository root."""
from pathlib import Path
import hashlib, json, shutil, wave, math, struct

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'design' / 'light'
TARGET = ROOT / 'app' / 'src' / 'main' / 'assets'

# Japanese copy is authored from the Korean sign and travel context, not from the English UI.
JA = {
 'subway': ('地下鉄', '地下鉄の駅や乗り場を探すときの目印です。'),
 'exit': ('出口', '出口番号を確認すると目的の通りに出やすくなります。'),
 'busstop': ('バス停', '停留所の路線番号を確認して乗りましょう。'),
 'transfer': ('乗り換え', '別の路線へ乗り換える案内を示します。'),
 'platform': ('乗り場', '電車に乗る前にホーム番号を確認しましょう。'),
 'taxi': ('タクシー', 'タクシー乗り場を探すときの目印です。'),
 'parking': ('駐車場', '車を停められる場所を示します。'),
 'train_station': ('鉄道駅', '長距離列車に乗る駅を探すときの目印です。'),
 'elevator': ('エレベーター', '階段を使わずに移動したいときに探してください。'),
 'emergency_exit': ('非常口', '緊急時はこの表示に沿って避難してください。'),
 'cafe': ('カフェ', 'コーヒーや飲み物を楽しめる店です。'),
 'restaurant': ('食堂・飲食店', '食事をする店を探すときに見かけます。'),
 'coffee': ('コーヒー', 'カフェの看板やメニューに載っています。'),
 'noodles': ('麺料理', '韓国の麺料理を出す店の目印です。'),
 'snack_bar': ('韓国の軽食店', 'キンパやトッポッキなどを気軽に食べられる店です。'),
 'kimbap': ('キンパ', 'ご飯と具を海苔で巻いた韓国の軽食です。'),
 'bakery': ('パン屋', 'パンや焼き菓子を買える店です。'),
 'chicken': ('韓国式フライドチキン', '店の看板では揚げたチキンを指すことが多いです。'),
 'drinks': ('飲み物', 'メニューや自動販売機で見かけます。'),
 'takeout': ('持ち帰り', '店内で食べずに持ち帰りたいときに使います。'),
 'shop': ('コンビニ', '飲み物や日用品を買える身近な店です。'),
 'laundry': ('クリーニング店', '衣服の洗濯やドライクリーニングを頼めます。'),
 'mart': ('スーパー', '食品や日用品を買える店です。'),
 'market': ('市場', '食材や品物を扱う店が集まる場所です。'),
 'bookstore': ('書店', '本を買える店です。'),
 'salon': ('美容室', '髪を切ったり整えたりする店です。'),
 'bank': ('銀行', '銀行の窓口やサービスを探す目印です。'),
 'atm': ('ATM', '現金を引き出せる機械です。'),
 'post_office': ('郵便局', '手紙や荷物を送るときに利用します。'),
 'repair': ('洋服のお直し', '服の丈直しや修理を頼める店で見かけます。'),
 'hotel': ('ホテル', '宿泊先を探すときの目印です。'),
 'restroom': ('トイレ', 'トイレの場所を示します。'),
 'men': ('男性用', 'トイレなどの男性用入口に表示されます。'),
 'women': ('女性用', 'トイレなどの女性用入口に表示されます。'),
 'information': ('案内所', '道順や施設について相談できる場所です。'),
 'lobby': ('ロビー', '建物に入ってすぐの共用スペースです。'),
 'baggage_storage': ('荷物預かり', '手荷物を預けられる場所です。'),
 'reception': ('受付', 'チェックインや手続きの窓口です。'),
 'shower': ('シャワー室', 'シャワーを使える部屋です。'),
 'locker': ('ロッカー', '荷物を入れておける設備です。'),
 'pharmacy': ('薬局', '薬を買いたいときに探す表示です。'),
 'hospital': ('病院', '病院や医療機関を示します。'),
 'clinic': ('クリニック・診療所', '地域の診療所を指し、大病院とは限りません。'),
 'emergency_room': ('救急外来', '急なけがや病気のときに向かう場所です。'),
 'dentist': ('歯科', '歯の診察や治療を受けられます。'),
 'eye_clinic': ('眼科', '目の診察や治療を受けられます。'),
 'skin_clinic': ('皮膚科', '皮膚の症状について診てもらえます。'),
 'health_center': ('保健所', '地域の公衆衛生サービスを扱う施設です。'),
 'registration': ('診察受付', '診察を受ける前の手続きをする場所です。'),
 'consultation': ('診察', '医師に診てもらうことを示します。'),
 'entrance': ('入口', '建物や店に入る方向を示します。'),
 'closed': ('本日休業', '今日は営業していないという案内です。閉店とは限りません。'),
 'open': ('営業中', '今、店が開いていることを示します。'),
 'hours': ('営業時間', '開店と閉店の時刻を確認できます。'),
 'no_entry': ('立入禁止', 'この先には入らないでください。'),
 'no_smoking': ('禁煙', 'ここではたばこを吸えません。'),
 'free_wifi': ('無料Wi-Fi', '無料で使えるWi-Fiがあるという案内です。'),
 'cashier': ('レジ', '支払いをする場所です。'),
 'sold_out': ('売り切れ', 'その商品は今は購入できません。'),
 'caution': ('注意', '周囲の危険や案内に気をつけてください。'),
}
JA_DECK = {
 'transport': ('交通・移動', '駅、乗り換え、行き先を見つける'),
 'food': ('飲食', 'カフェ、食堂、メニューを読む'),
 'shopping': ('買い物・暮らし', '身近な店と生活サービス'),
 'facilities': ('宿泊・施設', '旅行中に使う場所と設備'),
 'health': ('医療・サービス', '診療科や医療施設を見分ける'),
 'notices': ('利用案内', '入口や店頭の短いお知らせ'),
}
ALIASES_EN = {
 'subway': ['metro', 'underground'], 'busstop': ['bus stop'], 'transfer': ['change lines'],
 'platform': ['train platform'], 'parking': ['car park'], 'emergency_exit': ['fire exit'],
 'snack_bar': ['bunsik', 'Korean snack shop'], 'kimbap': ['gimbap'],
 'takeout': ['takeaway', 'to go'], 'shop': ['convenience store'],
 'laundry': ['dry cleaner'], 'salon': ['hairdresser'], 'atm': ['cash machine'],
 'repair': ['alterations'], 'restroom': ['toilet', 'bathroom'],
 'information': ['information center'], 'baggage_storage': ['luggage lockers'],
 'reception': ['front desk'], 'locker': ['storage locker'], 'pharmacy': ['chemist'],
 'clinic': ['doctor office', 'medical clinic'], 'emergency_room': ['ER', 'emergency department'],
 'registration': ['check in'], 'consultation': ['doctor visit'], 'closed': ['closed today'],
 'hours': ['opening hours'], 'cashier': ['checkout'], 'sold_out': ['unavailable'],
}
ALIASES_JA = {
 'subway': ['メトロ'], 'transfer': ['乗換', '乗りかえ'], 'busstop': ['バス乗り場'],
 'snack_bar': ['プンシク', '軽食'], 'takeout': ['テイクアウト', 'お持ち帰り'],
 'shop': ['コンビニエンスストア'], 'laundry': ['洗濯屋'], 'restroom': ['お手洗い', '便所'],
 'clinic': ['診療所', '医院'], 'pharmacy': ['薬店'], 'closed': ['休み', '休業'],
 'open': ['開店中'], 'cashier': ['会計', '支払い'], 'sold_out': ['完売'],
}

def sha(path): return hashlib.sha256(path.read_bytes()).hexdigest()

def main():
    decks = json.loads((SOURCE / 'decks.json').read_text(encoding='utf-8'))
    signs = json.loads((SOURCE / 'signs.json').read_text(encoding='utf-8'))
    assert len(decks) == 6 and len(signs) == 60 and len({s['id'] for s in signs}) == 60
    assert set(JA) == {s['id'] for s in signs}
    assert all(sum(s['deck'] == d['id'] for s in signs) == 10 for d in decks)
    for d in decks:
        d['jaTitle'], d['jaDescription'] = JA_DECK[d['id']]
        d['enReviewStatus'] = d['jaReviewStatus'] = 'draft'
    output = []
    manifest = {}
    for i, s in enumerate(signs):
        sid = s['id']
        paths = {
            f'signs/{sid}.png': SOURCE / 'generated' / 'sign-edits' / f'{sid}.png',
            f'audio/male/{sid}.mp3': SOURCE / 'audio' / 'typecast' / f'{sid}.mp3',
            f'audio/female/{sid}.mp3': SOURCE / 'audio' / 'typecast' / 'female' / f'{sid}.mp3',
        }
        for relative, source in paths.items():
            assert source.is_file() and source.stat().st_size > 100, source
            dest = TARGET / relative
            dest.parent.mkdir(parents=True, exist_ok=True)
            if not dest.exists() or sha(dest) != sha(source): shutil.copyfile(source, dest)
            manifest[relative] = sha(dest)
        meaning, tip = JA[sid]
        output.append(dict(id=sid, deck=s['deck'], korean=s['text'], order=i,
                           enMeaning=s['meaning'], enTip=s['tip'], enReading=s['roman'],
                           jaMeaning=meaning, jaTip=tip, jaReading=s['roman'],
                           enAliases=ALIASES_EN.get(sid, []), jaAliases=ALIASES_JA.get(sid, []),
                           enAlt=f'Korean sign displaying {s["text"]}',
                           jaAlt=f'「{s["text"]}」と書かれた韓国語の看板',
                           enReviewStatus='draft', jaReviewStatus='draft', revision=1))
    for relative, source in {
        'logo.png': SOURCE / 'assets' / 'read-korea-launch.png',
        **{f'decks/{d["id"]}.png': SOURCE / 'generated' / d['photo'] for d in decks},
    }.items():
        dest = TARGET / relative
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, dest)
        manifest[relative] = sha(dest)
    (TARGET / 'catalog.json').write_text(json.dumps({'version':1,'decks':decks,'signs':output}, ensure_ascii=False, indent=2), encoding='utf-8')
    result = TARGET / 'audio' / 'result.wav'
    with wave.open(str(result), 'wb') as sound:
        sound.setnchannels(1); sound.setsampwidth(2); sound.setframerate(22050)
        frames = []
        for i in range(int(.75 * 22050)):
            t = i / 22050
            frequency = 660 if t < .24 else 880 if t < .48 else 1100
            envelope = min(1, t * 35) * max(0, 1 - max(0, t - .53) * 4)
            frames.append(struct.pack('<h', int(12000 * envelope * math.sin(2 * math.pi * frequency * t))))
        sound.writeframes(b''.join(frames))
    manifest['audio/result.wav'] = sha(result)
    (ROOT / 'docs' / 'CP-007-asset-hashes.json').write_text(json.dumps(manifest, indent=2), encoding='utf-8')
    assert len([p for p in manifest if p.startswith('signs/')]) == 60
    assert len([p for p in manifest if p.endswith('.mp3')]) == 120
    print('Validated 6 decks, 60 signs, 60 edited photos, 120 Typecast MP3 files.')

if __name__ == '__main__': main()
