import { Link } from 'react-router-dom';

export default function Masonry({ images }) {
  return (
    <ul className="masonry">
      {images.map((image) => (
        <li className="masonry__item" key={image.id}>
          <Link to={`/images/${image.id}`} className="tile" style={{ aspectRatio: `${image.width} / ${image.height}` }}>
            <img className="tile__img" src={image.thumbUrl} alt={image.title || 'Untitled image'} loading="lazy" />
            {image.title && <span className="tile__title">{image.title}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
