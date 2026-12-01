import React, {useEffect, useId, useMemo, useRef, useState} from 'react';
import {
  MOTION_WIDTH, MOTION_HEIGHT, MOTION_SAMPLES, MOTION_INITIAL,
  makeMotionBlur, countChangedPixels,
} from './motion-core.mjs';
import './playground.css';

function Preview({kind, title, detail, pixels}) {
  const ref = useRef(null);
  const [unsupported, setUnsupported] = useState(false);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let ctx;
    try { ctx = canvas.getContext('2d', {alpha: false}); } catch { ctx = null; }
    if (!ctx) {
      setUnsupported(true);
      return;
    }
    const image = ctx.createImageData(MOTION_WIDTH, MOTION_HEIGHT);
    image.data.set(pixels);
    ctx.putImageData(image, 0, 0);
  }, [pixels]);
  return <figure className="vp-motion__panel" data-vp-motion-panel={kind}>
    <figcaption><strong>{title}</strong><span>{detail}</span></figcaption>
    <canvas ref={ref} width={MOTION_WIDTH} height={MOTION_HEIGHT} role="img"
      aria-label={title + '：移動する標識と固定背景のモーションブラー実験'} />
    {unsupported && <p className="vp-motion__fallback" role="status">この端末ではCanvas 2Dを利用できないため、比較画像を表示できません。</p>}
  </figure>;
}

export default function MotionBlurPlayground() {
  const id = useId();
  const [pattern, setPattern] = useState(MOTION_INITIAL.pattern);
  const [direction, setDirection] = useState(MOTION_INITIAL.direction);
  const [speed, setSpeed] = useState(MOTION_INITIAL.speed);
  const [shutter, setShutter] = useState(MOTION_INITIAL.shutter);
  const frames = useMemo(() => makeMotionBlur(MOTION_WIDTH, MOTION_HEIGHT,
    {pattern, direction, speed, shutter}), [pattern, direction, speed, shutter]);
  const changed = useMemo(() => countChangedPixels(frames.single, frames.shutter), [frames]);
  const exposure = shutter / 360 * 100;
  const reset = () => {
    setPattern(MOTION_INITIAL.pattern);
    setDirection(MOTION_INITIAL.direction);
    setSpeed(MOTION_INITIAL.speed);
    setShutter(MOTION_INITIAL.shutter);
  };
  return <section className="vp-motion" data-vp-motion="ready"
    data-vp-motion-pattern={pattern} data-vp-motion-direction={direction}
    data-vp-motion-speed={speed} data-vp-motion-shutter={shutter}
    aria-labelledby={id + '-title'}>
    <h3 id={id + '-title'}>シャッター時間と移動方向を変える</h3>
    <p>固定背景の上を標識が1フレームあたり一定距離だけ動く様子を、露出区間の積分と端点ブレンドで比べます。</p>
    <div className="vp-motion__previews">
      <Preview kind="single" title="01 / 単一フレーム" detail="露出を1点へ切り詰めた状態" pixels={frames.single} />
      <Preview kind="shutter" title="02 / シャッター積分" detail={`${MOTION_SAMPLES}枚の中間フレームを平均`} pixels={frames.shutter} />
      <Preview kind="blend" title="03 / 端点2枚ブレンド" detail="同じ露出区間の両端だけを平均" pixels={frames.blend} />
    </div>
    <p className="vp-motion__metric" aria-live="polite">
      露出区間：<strong>{exposure.toFixed(0)}%</strong>（シャッター角 {shutter}°） ／
      単一フレームとの差分画素：<strong>{changed.toLocaleString('ja-JP')}</strong>
    </p>
    <p className="vp-motion__note">これは等速・等方位の移動だけを扱う教材です。回転、ズーム、遮蔽、被写体ごとの速度差、実際のカメラや編集ソフトの内部処理は再現しません。</p>
    <div className="vp-motion__controls">
      <label><span>テスト画像</span>
        <select aria-label="テスト画像" value={pattern} onChange={(e) => setPattern(e.target.value)}>
          <option value="bars">縞模様と水平線</option>
          <option value="night">夜景の建物と窓</option>
        </select></label>
      <label><span>移動方向</span>
        <select aria-label="移動方向" value={direction} onChange={(e) => setDirection(e.target.value)}>
          <option value="horizontal">水平（右）</option>
          <option value="diagonal">斜め（右下）</option>
          <option value="vertical">垂直（下）</option>
        </select></label>
      <label><span>1フレームの移動量：<output htmlFor={id + '-speed'}>{speed} px</output></span>
        <input id={id + '-speed'} type="range" min="16" max="96" step="8"
          aria-label="1フレームの移動量" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} /></label>
      <label><span>シャッター角：<output htmlFor={id + '-shutter'}>{shutter}°</output></span>
        <input id={id + '-shutter'} type="range" min="0" max="360" step="15"
          aria-label="シャッター角" value={shutter} onChange={(e) => setShutter(Number(e.target.value))} /></label>
    </div>
    <button type="button" className="vp-motion__reset" onClick={reset}>初期値に戻す</button>
  </section>;
}

