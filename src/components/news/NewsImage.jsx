import { useState } from "react";
import { imageDimensionsOkay, imageFit, resolveNewsImages } from "../../shared/news-images.js";

function ImageAttempt({ candidates, illustrationLabel, visible }) {
    const [index, setIndex] = useState(0);
    const [fit, setFit] = useState("");
    const image = candidates[index];
    function advance() {
        setFit("");
        setIndex(index + 1);
    }
    function onLoad(event) {
        const { naturalWidth, naturalHeight } = event.currentTarget;
        if (image.original && !imageDimensionsOkay(naturalWidth, naturalHeight)) return advance();
        setFit(image.original ? imageFit(image.src, naturalWidth, naturalHeight) : "contain");
    }

    return <figure className="news__media" data-loading={image && !fit ? "true" : undefined}>
        {image && <img key={image.src} src={image.src} alt="" loading={visible ? "eager" : "lazy"}
            decoding="async" referrerPolicy="no-referrer"
            data-fit={fit || "pending"} onLoad={onLoad} onError={advance} />}
        {image && !image.original && fit && <figcaption>{illustrationLabel}</figcaption>}
    </figure>;
}

export function NewsImage({ article, topic, illustrationLabel, visible = true }) {
    const candidates = resolveNewsImages(article, { topic });
    return <ImageAttempt key={`${article.id}|${candidates.map(image => image.src).join("|")}`}
        candidates={candidates} illustrationLabel={illustrationLabel} visible={visible} />;
}
