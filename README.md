# FolkFrame

**Live:** https://folkframe.vercel.app

Turn a photo into Indian folk art: Warli, Madhubani, Pattachitra, Bandhani and more.
The neural network runs inside the browser, so the photo is never uploaded.

## What it does

- Paints a photo in one of eight built-in styles, or in the style of any picture you add
- Mixes two styles with one slider
- Changes how strong the style is
- Keeps the photo's real colours if you want only the brushwork
- Uses the graphics chip (WebGPU) when there is one, and falls back to the processor (WebAssembly)

## How it works

1. `src/lib/image.ts` shrinks the photo and turns it into numbers.
2. The encoder (the first part of VGG-19) turns the photo into 512 feature maps.
3. `src/lib/adain.ts` gives those maps the average and spread of the style's maps. This is AdaIN.
4. The decoder turns the maps back into a picture.

A style is just 1,024 numbers, so the built-in ones are computed ahead of time (`tools/make_stats.py`) and
mixing two styles is a weighted average. The photo's features are kept, so moving a slider only runs step 3 and 4.
All of this happens in a Web Worker, so the page stays smooth.

The model files were halved from 28 MB to 14 MB by storing the weights in 16 bits. `tools/export_onnx.py`
does the conversion and checks the result against PyTorch.

I did not train the network. It is the pre-trained model from pytorch-AdaIN; see `THIRD_PARTY.md`.
The style pictures are original drawings made by `tools/make_styles.py`.

## Run it

```bash
npm install
npm run dev     # http://localhost:3000
npm test
```

Built with Next.js, TypeScript, ONNX Runtime Web and Python (PyTorch, for the conversion).
Built by Akash Deshmukh with the help of AI coding tools.
