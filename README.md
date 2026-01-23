# 3D Photo Album Viewer

## 画像の設定方法

`src/modules/config.js` ファイルで画像URLを設定できます。

### 表紙画像の設定

```javascript
export const config = {
    // ... 他の設定 ...
    images: {
        // 表紙の画像URL（ImgBBなど）
        frontCover: 'https://i.ibb.co/xxxxxxx/cover.jpg',

        // 各ページの画像URL
        pages: []
    }
};
```

### ページ画像の設定

各ページに異なる画像を設定する場合:

```javascript
export const config = {
    // ... 他の設定 ...
    images: {
        frontCover: 'https://i.ibb.co/xxxxxxx/cover.jpg',

        // ページ数分の画像URL配列
        pages: [
            'https://i.ibb.co/xxxxxxx/page1.jpg',
            'https://i.ibb.co/xxxxxxx/page2.jpg',
            'https://i.ibb.co/xxxxxxx/page3.jpg',
            'https://i.ibb.co/xxxxxxx/page4.jpg',
            'https://i.ibb.co/xxxxxxx/page5.jpg',
            'https://i.ibb.co/xxxxxxx/page6.jpg',
            'https://i.ibb.co/xxxxxxx/page7.jpg',
            'https://i.ibb.co/xxxxxxx/page8.jpg',
            'https://i.ibb.co/xxxxxxx/page9.jpg',
            'https://i.ibb.co/xxxxxxx/page10.jpg',
            'https://i.ibb.co/xxxxxxx/page11.jpg',
            'https://i.ibb.co/xxxxxxx/page12.jpg'
        ]
    }
};
```

### デフォルト画像

- `frontCover` が `null` の場合、デフォルトの表紙デザインが使用されます
- `pages` 配列が空の場合、または指定されたインデックスに画像がない場合、自動生成された画像が使用されます

## 注意事項

1. **CORS対応**: ImgBBなどの画像ホスティングサービスはCORSに対応しているため、通常は問題ありません
2. **画像サイズ**: 高解像度の画像を使用すると読み込みに時間がかかる場合があります
3. **ページ数**: `pageCount` を変更した場合、それに応じて `pages` 配列の要素数も調整してください

## 開発サーバーの起動

```bash
npm run dev
```

ブラウザで `http://localhost:3000` にアクセスしてください。

## ビルド

```bash
npm run build
```
