// A channel avatar, or its initial on a coloured disc when YouTube sent no image.
export function Avatar({ src, name, size }: { src?: string; name: string; size: number }) {
  const style = { width: size, height: size };
  if (src)
    return (
      <img className="avatar" src={src} alt="" style={style} loading="lazy" referrerPolicy="no-referrer" />
    );
  return (
    <span className="avatar avatar-initial" style={{ ...style, fontSize: size / 2.2 }} aria-hidden="true">
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}
