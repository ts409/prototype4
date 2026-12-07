/* =================================
   HTML要素の取得
================================= */

const shareForm = document.getElementById("shareForm");
const workImage = document.getElementById("workImage");
const workTitle = document.getElementById("workTitle");
const workComment = document.getElementById("workComment");
const shareMessage = document.getElementById("shareMessage");

const openShareForm = document.getElementById("openShareForm");

const galleryGrid = document.getElementById("galleryGrid");
const galleryCount = document.getElementById("galleryCount");
const emptyMessage = document.getElementById("emptyMessage");

const detailOverlay = document.getElementById("detailOverlay");
const detailClose = document.getElementById("detailClose");
const detailTitle = document.getElementById("detailTitle");
const detailImage = document.getElementById("detailImage");
const detailComment = document.getElementById("detailComment");
const detailDelete = document.getElementById("detailDelete");


/* =================================
   IndexedDBの設定
================================= */

const DB_NAME = "EmoColorDatabase";
const STORE_NAME = "works";
const DB_VERSION = 1;

let db = null;
let currentWorkId = null;


/* =================================
   データベースを開く
================================= */

function openDatabase() {

    return new Promise((resolve, reject) => {

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {

            const database = event.target.result;

            if (!database.objectStoreNames.contains(STORE_NAME)) {

                database.createObjectStore(STORE_NAME, {
                    keyPath: "id",
                    autoIncrement: true
                });

            }

        };

        request.onsuccess = () => {

            db = request.result;

            resolve(db);

        };

        request.onerror = () => {

            reject(new Error("保存機能を開けませんでした。"));

        };

    });

}


/* =================================
   作品を保存する
================================= */

function addWork(work) {

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            STORE_NAME,
            "readwrite"
        );

        const store = transaction.objectStore(STORE_NAME);

        const request = store.add(work);

        request.onsuccess = () => {

            resolve(request.result);

        };

        request.onerror = () => {

            reject(new Error("作品を保存できませんでした。"));

        };

    });

}


/* =================================
   保存された作品を取得する
================================= */

function getAllWorks() {

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            STORE_NAME,
            "readonly"
        );

        const store = transaction.objectStore(STORE_NAME);

        const request = store.getAll();

        request.onsuccess = () => {

            resolve(request.result);

        };

        request.onerror = () => {

            reject(new Error("作品を読み込めませんでした。"));

        };

    });

}


/* =================================
   発表用サンプル作品の登録
================================= */

async function addSampleWorks() {

    const existingWorks = await getAllWorks();

    const samples = [
        {
            sampleKey: "sample-01",
            title: "朝焼けの色",
            comment: "新しい一日が始まるときの、明るい気持ちを表現しました。",
            imagePath: "images/sample-01.png"
        },
        {
            sampleKey: "sample-02",
            title: "雨の日の気持ち",
            comment: "雨の日に感じる、少し落ち着いた気持ちを色にしました。",
            imagePath: "images/sample-02.png"
        },
        {
            sampleKey: "sample-03",
            title: "自分らしさ",
            comment: "好きな色を組み合わせて、自分らしさを表現しました。",
            imagePath: "images/sample-03.png"
        }
    ];

    // まだ登録されていないサンプルだけを選ぶ
    const missingSamples = samples.filter(sample => {

        return !existingWorks.some(work => {
            return work.sampleKey === sample.sampleKey;
        });

    });

    if (missingSamples.length === 0) {
        return;
    }

    // サンプル画像を読み込む
    const preparedSamples = await Promise.all(
        missingSamples.map(async (sample) => {

            const response = await fetch(sample.imagePath);

            if (!response.ok) {

                throw new Error(
                    `${sample.imagePath} を読み込めませんでした。`
                );

            }

            const imageBlob = await response.blob();

            return {

                sampleKey: sample.sampleKey,
                title: sample.title,
                comment: sample.comment,
                image: imageBlob,
                createdAt: new Date().toISOString(),
                isSample: true

            };

        })
    );

    // データベースに保存
    for (const sample of preparedSamples) {

        await addWork(sample);

    }

}


/* =================================
   作品を削除する
================================= */

function deleteWork(id) {

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            STORE_NAME,
            "readwrite"
        );

        const store = transaction.objectStore(STORE_NAME);

        const request = store.delete(id);

        request.onsuccess = () => {

            resolve();

        };

        request.onerror = () => {

            reject(new Error("作品を削除できませんでした。"));

        };

    });

}


/* =================================
   ギャラリーの表示
================================= */

async function renderGallery() {

    try {

        const works = await getAllWorks();

        galleryGrid.innerHTML = "";

        galleryCount.textContent = `${works.length}作品`;

        emptyMessage.hidden = works.length > 0;

        works.forEach((work) => {

            const card = document.createElement("article");

            card.className = "work-card";


            // 作品画像
            const image = document.createElement("img");

            const imageUrl = URL.createObjectURL(work.image);

            image.src = imageUrl;
            image.alt = work.title;


            // 作品情報
            const content = document.createElement("div");

            content.className = "work-card-content";


            const title = document.createElement("h4");

            title.textContent = work.title;


            const comment = document.createElement("p");

            comment.textContent =
                work.comment || "コメントはありません。";


            content.append(title, comment);

            card.append(image, content);


            // 作品をクリックすると詳細を表示
            card.addEventListener("click", () => {

                showDetail(work, imageUrl);

            });


            galleryGrid.appendChild(card);

        });

    } catch (error) {

        shareMessage.textContent = error.message;

    }

}


/* =================================
   作品の詳細表示
================================= */

function showDetail(work, imageUrl) {

    currentWorkId = work.id;

    detailTitle.textContent = work.title;

    detailImage.src = imageUrl;

    detailImage.alt = work.title;

    detailComment.textContent =
        work.comment || "コメントはありません。";

    detailOverlay.classList.add("is-open");

    detailOverlay.setAttribute("aria-hidden", "false");

}


/* =================================
   詳細画面を閉じる
================================= */

function closeDetail() {

    detailOverlay.classList.remove("is-open");

    detailOverlay.setAttribute("aria-hidden", "true");

    detailImage.src = "";

    currentWorkId = null;

}


detailClose.addEventListener("click", closeDetail);


detailOverlay.addEventListener("click", (event) => {

    if (event.target === detailOverlay) {

        closeDetail();

    }

});


document.addEventListener("keydown", (event) => {

    if (event.key === "Escape") {

        closeDetail();

    }

});


/* =================================
   作品の削除
================================= */

detailDelete.addEventListener("click", async () => {

    if (currentWorkId === null) return;

    const confirmed = confirm(
        "この作品を削除しますか？"
    );

    if (!confirmed) return;

    try {

        await deleteWork(currentWorkId);

        closeDetail();

        await renderGallery();

    } catch (error) {

        shareMessage.textContent = error.message;

    }

});


/* =================================
   画像を読み込む
================================= */

function readImage(file) {

    return new Promise((resolve, reject) => {

        if (!file || file.type !== "image/png") {

            reject(new Error("PNG画像を選択してください。"));

            return;

        }

        const reader = new FileReader();

        reader.onload = () => {

            resolve(file);

        };

        reader.onerror = () => {

            reject(new Error("画像を読み込めませんでした。"));

        };

        reader.readAsArrayBuffer(file);

    });

}


/* =================================
   投稿フォームの開閉
================================= */

openShareForm.addEventListener("click", () => {

    shareForm.classList.toggle("is-open");

    if (shareForm.classList.contains("is-open")) {

        openShareForm.textContent = "閉じる";

        shareForm.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    } else {

        openShareForm.textContent = "＋ 作品を投稿する";

    }

});


/* =================================
   作品の投稿
================================= */

shareForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const file = workImage.files[0];

    const title = workTitle.value.trim();

    const comment = workComment.value.trim();


    if (!file) {

        shareMessage.textContent =
            "作品画像を選択してください。";

        return;

    }


    if (!title) {

        shareMessage.textContent =
            "作品タイトルを入力してください。";

        return;

    }


    shareMessage.textContent = "作品を登録しています…";


    try {

        const image = await readImage(file);

        const newWork = {

            title: title,

            comment: comment,

            image: image,

            createdAt: new Date().toISOString()

        };


        await addWork(newWork);

        shareForm.reset();

        shareMessage.textContent =
            "作品を登録しました！";

        await renderGallery();

    } catch (error) {

        shareMessage.textContent =
            error.message || "投稿に失敗しました。";

    }

});


/* =================================
   初期表示
================================= */

async function initializeShare() {

    try {

        // データベースを開く
        await openDatabase();

        // 発表用サンプル作品を登録
        await addSampleWorks();

        // ギャラリーを表示
        await renderGallery();

    } catch (error) {

        shareMessage.textContent = error.message;

    }

}

initializeShare();