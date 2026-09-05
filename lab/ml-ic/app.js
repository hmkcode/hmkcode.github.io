// ============================================================
// CONFIGURATION
// ============================================================

const MODEL_URL =
    "../models/mobilenet/model.json";

const FEATURE_NODE =
    "module_apply_default/MobilenetV2/Logits/AvgPool";

const IMAGE_SIZE =
    224;


// ============================================================
// DOM
// ============================================================

const loadModelButton =
    document.getElementById(
        "loadModelButton"
    );

const modelStatus =
    document.getElementById(
        "modelStatus"
    );

const modelStatusDot =
    document.getElementById(
        "modelStatusDot"
    );

const testFeatureButton =
    document.getElementById(
        "testFeatureButton"
    );

const datasetFolderInput =
    document.getElementById(
        "datasetFolderInput"
    );

const datasetSummary =
    document.getElementById(
        "datasetSummary"
    );

const imagesPerClassInput =
    document.getElementById(
        "imagesPerClass"
    );

const epochsInput =
    document.getElementById(
        "epochs"
    );

const validationPercentInput =
    document.getElementById(
        "validationPercent"
    );

const extractButton =
    document.getElementById(
        "extractButton"
    );

const trainButton =
    document.getElementById(
        "trainButton"
    );

const progressBar =
    document.getElementById(
        "progressBar"
    );

const progressLabel =
    document.getElementById(
        "progressLabel"
    );

const trainingSummary =
    document.getElementById(
        "trainingSummary"
    );

const singleImageInput =
    document.getElementById(
        "singleImageInput"
    );

const singlePreview =
    document.getElementById(
        "singlePreview"
    );

const singlePrediction =
    document.getElementById(
        "singlePrediction"
    );

const batchFolderInput =
    document.getElementById(
        "batchFolderInput"
    );

const runBatchButton =
    document.getElementById(
        "runBatchButton"
    );

const downloadCsvButton =
    document.getElementById(
        "downloadCsvButton"
    );

const batchInfo =
    document.getElementById(
        "batchInfo"
    );

const resultTableHead =
    document.getElementById(
        "resultTableHead"
    );

const resultTableBody =
    document.getElementById(
        "resultTableBody"
    );

const matrixCount =
    document.getElementById(
        "matrixCount"
    );

const statusLog =
    document.getElementById(
        "statusLog"
    );

const clearLogButton =
    document.getElementById(
        "clearLogButton"
    );


// ============================================================
// STATE
// ============================================================

let mobileNet =
    null;

let classifier =
    null;

let datasetFiles =
    [];

let classes =
    [];

let featuresTensor =
    null;

let labelsTensor =
    null;

let selectedSamples =
    [];

let batchFiles =
    [];

let batchResults =
    [];


// ============================================================
// STARTUP
// ============================================================

async function initializeApp() {

    statusLog.textContent =
        "";

    log(
        "Application ready."
    );

    log(
        "TensorFlow.js version: " +
        tf.version.tfjs
    );

    await tf.ready();

    log(
        "Backend: " +
        tf.getBackend()
    );

    log(
        "Click 'Load MobileNetV2' to begin."
    );
}


// ============================================================
// LOG
// ============================================================

function log(
    message = ""
) {

    console.log(
        message
    );

    statusLog.textContent +=
        message +
        "\n";

    statusLog.scrollTop =
        statusLog.scrollHeight;
}


clearLogButton.addEventListener(
    "click",
    () => {

        statusLog.textContent =
            "";
    }
);


// ============================================================
// PROGRESS
// ============================================================

function setProgress(
    percent,
    text
) {

    const safePercent =
        Math.max(
            0,
            Math.min(
                100,
                percent
            )
        );

    progressBar.style.width =
        safePercent +
        "%";

    progressLabel.textContent =
        text ||
        Math.round(
            safePercent
        ) +
        "%";
}


// ============================================================
// MODEL LOADING
// ============================================================

loadModelButton.addEventListener(
    "click",
    loadMobileNet
);


async function loadMobileNet() {

    if (
        mobileNet
    ) {

        log(
            "MobileNetV2 is already loaded."
        );

        return;
    }


    loadModelButton.disabled =
        true;

    modelStatus.textContent =
        "Loading MobileNetV2...";


    try {

        log("");

        log(
            "=================================="
        );

        log(
            "LOADING MOBILENETV2"
        );

        log(
            "=================================="
        );

        log(
            MODEL_URL
        );


        mobileNet =
            await tf.loadGraphModel(
                MODEL_URL
            );


        modelStatus.textContent =
            "MobileNetV2 loaded";

        modelStatusDot.classList.add(
            "ready"
        );


        log(
            "MobileNetV2 loaded successfully."
        );

        log(
            "Feature node:"
        );

        log(
            FEATURE_NODE
        );


        datasetFolderInput.disabled =
            false;

        testFeatureButton.disabled =
            false;

    }
    catch (
        error
    ) {

        console.error(
            error
        );

        mobileNet =
            null;

        modelStatus.textContent =
            "Model load failed";

        modelStatusDot.classList.remove(
            "ready"
        );

        log(
            "MODEL LOAD ERROR:"
        );

        log(
            error.message
        );

        loadModelButton.disabled =
            false;
    }
}


// ============================================================
// DATASET
// ============================================================

datasetFolderInput.addEventListener(
    "change",
    handleDatasetFolder
);


function handleDatasetFolder(
    event
) {

    resetTrainingState();


    const files =
        Array.from(
            event.target.files
        );


    datasetFiles =
        filterImageFiles(
            files
        );


    if (
        datasetFiles.length === 0
    ) {

        datasetSummary.innerHTML =
            "";

        log(
            "No training images found."
        );

        return;
    }


    const counts =
        {};


    for (
        const file
        of datasetFiles
    ) {

        const className =
            getImmediateParentFolder(
                file
            );


        if (
            !counts[
                className
            ]
        ) {

            counts[
                className
            ] =
                0;
        }


        counts[
            className
        ]++;
    }


    classes =
        Object
            .keys(
                counts
            )
            .sort();


    renderDatasetSummary(
        counts
    );


    extractButton.disabled =
        false;


    log("");

    log(
        "=================================="
    );

    log(
        "TRAINING DATASET"
    );

    log(
        "=================================="
    );


    log(
        "Images: " +
        datasetFiles.length
    );


    log(
        "Classes: " +
        classes.length
    );


    for (
        const className
        of classes
    ) {

        log(
            className +
            ": " +
            counts[
                className
            ]
        );
    }
}


function renderDatasetSummary(
    counts
) {

    let html =
        `
        <div class="summary-box">

            <span>
                Total images
            </span>

            <strong>
                ${datasetFiles.length}
            </strong>

        </div>

        <div class="summary-box">

            <span>
                Classes
            </span>

            <strong>
                ${classes.length}
            </strong>

        </div>
        `;


    for (
        const className
        of classes
    ) {

        html +=
            `
            <div class="summary-box">

                <span>
                    ${escapeHtml(className)}
                </span>

                <strong>
                    ${counts[className]}
                </strong>

            </div>
            `;
    }


    datasetSummary.innerHTML =
        html;
}


// ============================================================
// FILE HELPERS
// ============================================================

function filterImageFiles(
    files
) {

    return files.filter(
        file => {

            return (
                file.type.startsWith(
                    "image/"
                ) ||

                /\.(jpg|jpeg|png|bmp|webp)$/i
                    .test(
                        file.name
                    )
            );
        }
    );
}


function getPathParts(
    file
) {

    const relativePath =
        file.webkitRelativePath ||
        file.name;


    return relativePath
        .split("/")
        .filter(
            Boolean
        );
}


function getImmediateParentFolder(
    file
) {

    const parts =
        getPathParts(
            file
        );


    if (
        parts.length < 2
    ) {

        return "(root)";
    }


    return parts[
        parts.length - 2
    ];
}


function getFolderPath(
    file
) {

    const parts =
        getPathParts(
            file
        );


    if (
        parts.length <= 1
    ) {

        return "(root)";
    }


    parts.pop();


    return parts.join(
        "/"
    );
}


// ============================================================
// IMAGE LOADING
// ============================================================

function fileToImage(
    file
) {

    return new Promise(
        (
            resolve,
            reject
        ) => {

            const image =
                new Image();


            const url =
                URL.createObjectURL(
                    file
                );


            image.onload =
                () => {

                    URL.revokeObjectURL(
                        url
                    );

                    resolve(
                        image
                    );
                };


            image.onerror =
                () => {

                    URL.revokeObjectURL(
                        url
                    );

                    reject(
                        new Error(
                            "Unable to load image: " +
                            file.name
                        )
                    );
                };


            image.src =
                url;
        }
    );
}


// ============================================================
// IMAGE PREPROCESSING
// ============================================================

function preprocessImage(
    image
) {

    return tf.tidy(
        () => {

            let tensor =
                tf.browser.fromPixels(
                    image,
                    3
                );


            tensor =
                tf.image.resizeBilinear(
                    tensor,
                    [
                        IMAGE_SIZE,
                        IMAGE_SIZE
                    ]
                );


            tensor =
                tensor
                    .toFloat()
                    .div(
                        127.5
                    )
                    .sub(
                        1
                    );


            return tensor.expandDims(
                0
            );
        }
    );
}


// ============================================================
// FEATURE EXTRACTION
// ============================================================

function extractFeatureTensor(
    inputTensor
) {

    return tf.tidy(
        () => {

            const raw =
                mobileNet.execute(
                    inputTensor,
                    FEATURE_NODE
                );


            return raw.reshape(
                [
                    raw.shape[0],
                    -1
                ]
            );
        }
    );
}


// ============================================================
// TEST FEATURE NODE
// ============================================================

testFeatureButton.addEventListener(
    "click",
    testFeatureLayer
);


async function testFeatureLayer() {

    if (
        !mobileNet
    ) {

        log(
            "Load MobileNetV2 first."
        );

        return;
    }


    if (
        datasetFiles.length === 0
    ) {

        log(
            "Select training dataset first."
        );

        return;
    }


    let input =
        null;

    let feature =
        null;


    try {

        const file =
            datasetFiles[0];


        const image =
            await fileToImage(
                file
            );


        input =
            preprocessImage(
                image
            );


        feature =
            extractFeatureTensor(
                input
            );


        log("");

        log(
            "FEATURE TEST"
        );


        log(
            "Image: " +
            file.webkitRelativePath
        );


        log(
            "Feature shape: " +
            JSON.stringify(
                feature.shape
            )
        );


        log(
            "Feature dtype: " +
            feature.dtype
        );

    }
    catch (
        error
    ) {

        console.error(
            error
        );

        log(
            "FEATURE TEST ERROR:"
        );

        log(
            error.message
        );
    }
    finally {

        if (
            input &&
            !input.isDisposed
        ) {

            input.dispose();
        }


        if (
            feature &&
            !feature.isDisposed
        ) {

            feature.dispose();
        }
    }
}


// ============================================================
// RANDOM SHUFFLE
// ============================================================

function shuffleArray(
    array
) {

    for (
        let i =
            array.length - 1;

        i > 0;

        i--
    ) {

        const j =
            Math.floor(
                Math.random() *
                (
                    i + 1
                )
            );


        [
            array[i],
            array[j]
        ] =
        [
            array[j],
            array[i]
        ];
    }


    return array;
}


// ============================================================
// SELECT BALANCED TRAINING SET
// ============================================================

function selectTrainingSubset() {

    const limit =
        Math.max(
            1,
            parseInt(
                imagesPerClassInput.value,
                10
            )
        );


    const byClass =
        {};


    for (
        const className
        of classes
    ) {

        byClass[
            className
        ] =
            [];
    }


    for (
        const file
        of datasetFiles
    ) {

        const className =
            getImmediateParentFolder(
                file
            );


        if (
            byClass[
                className
            ]
        ) {

            byClass[
                className
            ].push(
                file
            );
        }
    }


    const selected =
        [];


    classes.forEach(
        (
            className,
            classIndex
        ) => {

            const shuffled =
                shuffleArray(
                    [
                        ...byClass[
                            className
                        ]
                    ]
                );


            const count =
                Math.min(
                    limit,
                    shuffled.length
                );


            for (
                let i = 0;

                i < count;

                i++
            ) {

                selected.push(
                    {
                        file:
                            shuffled[i],

                        className,

                        classIndex
                    }
                );
            }
        }
    );


    return shuffleArray(
        selected
    );
}


// ============================================================
// EXTRACT TRAINING FEATURES
// ============================================================

extractButton.addEventListener(
    "click",
    extractTrainingFeatures
);


async function extractTrainingFeatures() {

    if (
        !mobileNet ||
        datasetFiles.length === 0
    ) {

        return;
    }


    resetFeatureTensors();


    selectedSamples =
        selectTrainingSubset();


    extractButton.disabled =
        true;

    trainButton.disabled =
        true;

    datasetFolderInput.disabled =
        true;


    const featureArrays =
        [];

    const labelIndices =
        [];


    let featureSize =
        null;


    setProgress(
        0,
        "Starting feature extraction..."
    );


    log("");

    log(
        "=================================="
    );

    log(
        "FEATURE EXTRACTION"
    );

    log(
        "=================================="
    );


    log(
        "Selected images: " +
        selectedSamples.length
    );


    try {

        for (
            let i = 0;

            i <
            selectedSamples.length;

            i++
        ) {

            const sample =
                selectedSamples[i];


            const image =
                await fileToImage(
                    sample.file
                );


            const input =
                preprocessImage(
                    image
                );


            const feature =
                extractFeatureTensor(
                    input
                );


            if (
                featureSize === null
            ) {

                featureSize =
                    feature.shape[1];


                log(
                    "Feature size: " +
                    featureSize
                );
            }


            const values =
                await feature.data();


            featureArrays.push(
                Array.from(
                    values
                )
            );


            labelIndices.push(
                sample.classIndex
            );


            input.dispose();

            feature.dispose();


            const done =
                i + 1;


            const percent =
                (
                    done /
                    selectedSamples.length
                ) *
                100;


            setProgress(
                percent,
                "Extracting " +
                done +
                " / " +
                selectedSamples.length
            );


            if (
                i % 5 === 0
            ) {

                await tf.nextFrame();
            }
        }


        featuresTensor =
            tf.tensor2d(
                featureArrays,
                [
                    featureArrays.length,
                    featureSize
                ],
                "float32"
            );


        const labelIndexTensor =
            tf.tensor1d(
                labelIndices,
                "int32"
            );


        labelsTensor =
            tf.oneHot(
                labelIndexTensor,
                classes.length
            ).toFloat();


        labelIndexTensor.dispose();


        log(
            "Feature extraction complete."
        );


        log(
            "Features: " +
            JSON.stringify(
                featuresTensor.shape
            )
        );


        log(
            "Labels: " +
            JSON.stringify(
                labelsTensor.shape
            )
        );


        setProgress(
            100,
            "Features ready"
        );


        trainingSummary.innerHTML =
            `
            <div class="summary-box">

                <span>
                    Samples
                </span>

                <strong>
                    ${featuresTensor.shape[0]}
                </strong>

            </div>

            <div class="summary-box">

                <span>
                    Feature size
                </span>

                <strong>
                    ${featuresTensor.shape[1]}
                </strong>

            </div>

            <div class="summary-box">

                <span>
                    Classes
                </span>

                <strong>
                    ${classes.length}
                </strong>

            </div>
            `;


        trainButton.disabled =
            false;

    }
    catch (
        error
    ) {

        console.error(
            error
        );


        log(
            "FEATURE EXTRACTION ERROR:"
        );

        log(
            error.message
        );


        setProgress(
            0,
            "Feature extraction failed"
        );
    }
    finally {

        extractButton.disabled =
            false;

        datasetFolderInput.disabled =
            false;
    }
}


// ============================================================
// BUILD CLASSIFIER
// ============================================================

function buildClassifier(
    featureSize,
    classCount
) {

    const model =
        tf.sequential();


    model.add(
        tf.layers.dense(
            {
                inputShape:
                    [
                        featureSize
                    ],

                units:
                    128,

                activation:
                    "relu",

                kernelInitializer:
                    "heNormal"
            }
        )
    );


    model.add(
        tf.layers.dropout(
            {
                rate:
                    0.3
            }
        )
    );


    model.add(
        tf.layers.dense(
            {
                units:
                    classCount,

                activation:
                    "softmax"
            }
        )
    );


    model.compile(
        {
            optimizer:
                tf.train.adam(
                    0.001
                ),

            loss:
                "categoricalCrossentropy",

            metrics:
                [
                    "accuracy"
                ]
        }
    );


    return model;
}


// ============================================================
// TRAIN CLASSIFIER
// ============================================================

trainButton.addEventListener(
    "click",
    trainClassifier
);


async function trainClassifier() {

    if (
        !featuresTensor ||
        !labelsTensor
    ) {

        log(
            "Extract features first."
        );

        return;
    }


    if (
        classifier
    ) {

        classifier.dispose();

        classifier =
            null;
    }


    const featureSize =
        featuresTensor.shape[1];


    const epochs =
        Math.max(
            1,
            parseInt(
                epochsInput.value,
                10
            )
        );


    const validationSplit =
        Math.min(
            0.4,
            Math.max(
                0.05,
                parseInt(
                    validationPercentInput.value,
                    10
                ) /
                100
            )
        );


    classifier =
        buildClassifier(
            featureSize,
            classes.length
        );


    trainButton.disabled =
        true;

    extractButton.disabled =
        true;

    datasetFolderInput.disabled =
        true;


    log("");

    log(
        "=================================="
    );

    log(
        "TRAINING"
    );

    log(
        "=================================="
    );


    try {

        await classifier.fit(
            featuresTensor,
            labelsTensor,
            {
                epochs,

                batchSize:
                    16,

                validationSplit,

                shuffle:
                    true,

                callbacks:
                    {

                        onEpochEnd:
                            async (
                                epoch,
                                logs
                            ) => {

                                const completed =
                                    epoch +
                                    1;


                                const percent =
                                    (
                                        completed /
                                        epochs
                                    ) *
                                    100;


                                const acc =
                                    logs.acc ??
                                    logs.accuracy ??
                                    0;


                                const valAcc =
                                    logs.val_acc ??
                                    logs.val_accuracy ??
                                    0;


                                setProgress(
                                    percent,
                                    "Epoch " +
                                    completed +
                                    " / " +
                                    epochs
                                );


                                trainingSummary.innerHTML =
                                    `
                                    <div class="summary-box">

                                        <span>
                                            Epoch
                                        </span>

                                        <strong>
                                            ${completed}/${epochs}
                                        </strong>

                                    </div>

                                    <div class="summary-box">

                                        <span>
                                            Train accuracy
                                        </span>

                                        <strong>
                                            ${(acc * 100).toFixed(1)}%
                                        </strong>

                                    </div>

                                    <div class="summary-box">

                                        <span>
                                            Validation accuracy
                                        </span>

                                        <strong>
                                            ${(valAcc * 100).toFixed(1)}%
                                        </strong>

                                    </div>

                                    <div class="summary-box">

                                        <span>
                                            Loss
                                        </span>

                                        <strong>
                                            ${logs.loss.toFixed(4)}
                                        </strong>

                                    </div>
                                    `;


                                log(
                                    "Epoch " +
                                    completed +
                                    "/" +
                                    epochs +
                                    " | loss=" +
                                    logs.loss.toFixed(4) +
                                    " | acc=" +
                                    (
                                        acc *
                                        100
                                    ).toFixed(1) +
                                    "%" +
                                    " | val_acc=" +
                                    (
                                        valAcc *
                                        100
                                    ).toFixed(1) +
                                    "%"
                                );


                                await tf.nextFrame();
                            }
                    }
            }
        );


        setProgress(
            100,
            "Training complete"
        );


        log(
            "Training completed successfully."
        );


        enableTesting();

    }
    catch (
        error
    ) {

        console.error(
            error
        );


        log(
            "TRAINING ERROR:"
        );

        log(
            error.message
        );


        setProgress(
            0,
            "Training failed"
        );
    }
    finally {

        trainButton.disabled =
            false;

        extractButton.disabled =
            false;

        datasetFolderInput.disabled =
            false;
    }
}


// ============================================================
// ENABLE TESTING
// ============================================================

function enableTesting() {

    singleImageInput.disabled =
        false;

    batchFolderInput.disabled =
        false;
}


// ============================================================
// PREDICT FILE
// ============================================================

async function predictFile(
    file
) {

    if (
        !classifier ||
        !mobileNet
    ) {

        throw new Error(
            "Classifier is not ready."
        );
    }


    let input =
        null;

    let feature =
        null;

    let output =
        null;


    try {

        const image =
            await fileToImage(
                file
            );


        input =
            preprocessImage(
                image
            );


        feature =
            extractFeatureTensor(
                input
            );


        output =
            classifier.predict(
                feature
            );


        const values =
            await output.data();


        const probabilities =
            Array.from(
                values
            );


        let bestIndex =
            0;


        for (
            let i = 1;

            i <
            probabilities.length;

            i++
        ) {

            if (
                probabilities[i] >
                probabilities[bestIndex]
            ) {

                bestIndex =
                    i;
            }
        }


        return {
            probabilities,
            bestIndex,
            predictedClass:
                classes[
                    bestIndex
                ],
            confidence:
                probabilities[
                    bestIndex
                ]
        };

    }
    finally {

        if (
            input &&
            !input.isDisposed
        ) {

            input.dispose();
        }


        if (
            feature &&
            !feature.isDisposed
        ) {

            feature.dispose();
        }


        if (
            output &&
            !output.isDisposed
        ) {

            output.dispose();
        }
    }
}


// ============================================================
// SINGLE IMAGE TEST
// ============================================================

singleImageInput.addEventListener(
    "change",
    testSingleImage
);


async function testSingleImage(
    event
) {

    const file =
        event.target.files[0];


    if (
        !file
    ) {

        return;
    }


    if (
        !classifier
    ) {

        log(
            "Train the classifier first."
        );

        return;
    }


    const previewUrl =
        URL.createObjectURL(
            file
        );


    singlePreview.src =
        previewUrl;

    singlePreview.style.display =
        "block";


    singlePreview.onload =
        () => {

            URL.revokeObjectURL(
                previewUrl
            );
        };


    singlePrediction.innerHTML =
        "Classifying...";


    try {

        const result =
            await predictFile(
                file
            );


        renderSinglePrediction(
            result
        );


        log("");

        log(
            "SINGLE IMAGE TEST"
        );

        log(
            file.name +
            " -> " +
            result.predictedClass +
            " (" +
            (
                result.confidence *
                100
            ).toFixed(
                2
            ) +
            "%)"
        );

    }
    catch (
        error
    ) {

        console.error(
            error
        );

        singlePrediction.innerHTML =
            escapeHtml(
                error.message
            );
    }
}


function renderSinglePrediction(
    result
) {

    let html =
        `
        <div class="prediction-title">

            ${escapeHtml(
                result.predictedClass
            )}

            <div
                style="
                    font-size:14px;
                    color:var(--muted);
                    margin-top:5px;
                "
            >
                ${(result.confidence * 100).toFixed(2)}%
                confidence
            </div>

        </div>
        `;


    const rows =
        classes.map(
            (
                className,
                index
            ) => {

                return {
                    className,

                    probability:
                        result.probabilities[
                            index
                        ]
                };
            }
        );


    rows.sort(
        (
            a,
            b
        ) =>
            b.probability -
            a.probability
    );


    for (
        const row
        of rows
    ) {

        const percent =
            row.probability *
            100;


        html +=
            `
            <div class="confidence-row">

                <div class="confidence-label">

                    <span>
                        ${escapeHtml(
                            row.className
                        )}
                    </span>

                    <span>
                        ${percent.toFixed(2)}%
                    </span>

                </div>

                <div class="confidence-track">

                    <div
                        class="confidence-fill"
                        style="
                            width:
                            ${percent}%;
                        "
                    ></div>

                </div>

            </div>
            `;
    }


    singlePrediction.innerHTML =
        html;
}


// ============================================================
// BATCH FOLDER
// ============================================================

batchFolderInput.addEventListener(
    "change",
    handleBatchFolder
);


function handleBatchFolder(
    event
) {

    const allFiles =
        Array.from(
            event.target.files
        );


    batchFiles =
        filterImageFiles(
            allFiles
        );


    batchResults =
        [];


    downloadCsvButton.disabled =
        true;


    if (
        batchFiles.length === 0
    ) {

        runBatchButton.disabled =
            true;

        batchInfo.textContent =
            "No images found in the selected folder.";

        return;
    }


    runBatchButton.disabled =
        !classifier;


    const rootFolder =
        getPathParts(
            batchFiles[0]
        )[0] ||
        "(folder)";


    batchInfo.innerHTML =
        `
        <strong>
            ${escapeHtml(
                rootFolder
            )}
        </strong>

        <br>

        ${batchFiles.length}
        image(s) ready for classification.
        `;
}


// ============================================================
// RUN BATCH TEST
// ============================================================

runBatchButton.addEventListener(
    "click",
    runBatchTest
);


async function runBatchTest() {

    if (
        !classifier ||
        batchFiles.length === 0
    ) {

        return;
    }


    batchResults =
        [];


    runBatchButton.disabled =
        true;

    batchFolderInput.disabled =
        true;

    downloadCsvButton.disabled =
        true;


    buildResultTableHeader();


    resultTableBody.innerHTML =
        "";


    matrixCount.textContent =
        "";


    setProgress(
        0,
        "Starting folder test..."
    );


    log("");

    log(
        "=================================="
    );

    log(
        "BATCH FOLDER TEST"
    );

    log(
        "=================================="
    );


    log(
        "Images: " +
        batchFiles.length
    );


    try {

        for (
            let i = 0;

            i <
            batchFiles.length;

            i++
        ) {

            const file =
                batchFiles[i];


            let result;


            try {

                result =
                    await predictFile(
                        file
                    );


                const record =
                    {
                        folder:
                            getFolderPath(
                                file
                            ),

                        imageName:
                            file.name,

                        predictedClass:
                            result.predictedClass,

                        confidence:
                            result.confidence,

                        probabilities:
                            result.probabilities
                    };


                batchResults.push(
                    record
                );


                appendResultTableRow(
                    record
                );

            }
            catch (
                imageError
            ) {

                console.error(
                    imageError
                );


                const record =
                    {
                        folder:
                            getFolderPath(
                                file
                            ),

                        imageName:
                            file.name,

                        predictedClass:
                            "ERROR",

                        confidence:
                            0,

                        probabilities:
                            classes.map(
                                () => 0
                            ),

                        error:
                            imageError.message
                    };


                batchResults.push(
                    record
                );


                appendResultTableRow(
                    record
                );
            }


            const done =
                i +
                1;


            const percent =
                (
                    done /
                    batchFiles.length
                ) *
                100;


            setProgress(
                percent,
                "Testing " +
                done +
                " / " +
                batchFiles.length
            );


            matrixCount.textContent =
                done +
                " / " +
                batchFiles.length +
                " images";


            if (
                i % 3 === 0
            ) {

                await tf.nextFrame();
            }
        }


        setProgress(
            100,
            "Folder test complete"
        );


        downloadCsvButton.disabled =
            false;


        log(
            "Batch classification complete."
        );

    }
    catch (
        error
    ) {

        console.error(
            error
        );


        log(
            "BATCH ERROR:"
        );

        log(
            error.message
        );
    }
    finally {

        runBatchButton.disabled =
            false;

        batchFolderInput.disabled =
            false;
    }
}


// ============================================================
// RESULT TABLE
// ============================================================

function buildResultTableHeader() {

    let html =
        `
        <tr>

            <th>
                Folder
            </th>

            <th>
                Image
            </th>

            <th>
                Prediction
            </th>

            <th>
                Confidence
            </th>
        `;


    for (
        const className
        of classes
    ) {

        html +=
            `
            <th>
                ${escapeHtml(
                    className
                )} %
            </th>
            `;
    }


    html +=
        "</tr>";


    resultTableHead.innerHTML =
        html;
}


function appendResultTableRow(
    record
) {

    const row =
        document.createElement(
            "tr"
        );


    let html =
        `
        <td>
            ${escapeHtml(
                record.folder
            )}
        </td>

        <td>
            ${escapeHtml(
                record.imageName
            )}
        </td>

        <td class="prediction-cell">
            ${escapeHtml(
                record.predictedClass
            )}
        </td>

        <td>
            ${(record.confidence * 100).toFixed(2)}%
        </td>
        `;


    let bestIndex =
        -1;


    if (
        record.predictedClass !==
        "ERROR"
    ) {

        bestIndex =
            classes.indexOf(
                record.predictedClass
            );
    }


    for (
        let i = 0;

        i <
        classes.length;

        i++
    ) {

        const value =
            (
                record.probabilities[i] *
                100
            ).toFixed(
                2
            );


        const className =
            i === bestIndex
                ?
                "best-cell"
                :
                "";


        html +=
            `
            <td class="${className}">
                ${value}%
            </td>
            `;
    }


    row.innerHTML =
        html;


    resultTableBody.appendChild(
        row
    );
}


// ============================================================
// CSV EXPORT
// ============================================================

downloadCsvButton.addEventListener(
    "click",
    downloadBatchCsv
);


function downloadBatchCsv() {

    if (
        batchResults.length === 0
    ) {

        return;
    }


    const header =
        [
            "folder",
            "image",
            "prediction",
            "confidence_percent",
            ...classes.map(
                className =>
                    className +
                    "_percent"
            )
        ];


    const rows =
        [
            header
        ];


    for (
        const result
        of batchResults
    ) {

        rows.push(
            [
                result.folder,

                result.imageName,

                result.predictedClass,

                (
                    result.confidence *
                    100
                ).toFixed(
                    4
                ),

                ...result.probabilities.map(
                    value =>
                        (
                            value *
                            100
                        ).toFixed(
                            4
                        )
                )
            ]
        );
    }


    const csv =
        rows
            .map(
                row =>
                    row
                        .map(
                            csvEscape
                        )
                        .join(
                            ","
                        )
            )
            .join(
                "\n"
            );


    const blob =
        new Blob(
            [
                csv
            ],
            {
                type:
                    "text/csv;charset=utf-8"
            }
        );


    const url =
        URL.createObjectURL(
            blob
        );


    const anchor =
        document.createElement(
            "a"
        );


    anchor.href =
        url;

    anchor.download =
        "prediction-matrix.csv";


    document.body.appendChild(
        anchor
    );


    anchor.click();


    anchor.remove();


    URL.revokeObjectURL(
        url
    );
}


function csvEscape(
    value
) {

    const text =
        String(
            value ??
            ""
        );


    if (
        /[",\n]/.test(
            text
        )
    ) {

        return (
            '"' +
            text.replace(
                /"/g,
                '""'
            ) +
            '"'
        );
    }


    return text;
}


// ============================================================
// RESET HELPERS
// ============================================================

function resetFeatureTensors() {

    if (
        featuresTensor &&
        !featuresTensor.isDisposed
    ) {

        featuresTensor.dispose();
    }


    if (
        labelsTensor &&
        !labelsTensor.isDisposed
    ) {

        labelsTensor.dispose();
    }


    featuresTensor =
        null;

    labelsTensor =
        null;


    if (
        classifier
    ) {

        classifier.dispose();

        classifier =
            null;
    }


    trainButton.disabled =
        true;


    singleImageInput.disabled =
        true;

    batchFolderInput.disabled =
        true;

    runBatchButton.disabled =
        true;

    downloadCsvButton.disabled =
        true;
}


function resetTrainingState() {

    resetFeatureTensors();


    selectedSamples =
        [];


    trainingSummary.innerHTML =
        "";


    singlePrediction.innerHTML =
        "";


    singlePreview.style.display =
        "none";


    batchResults =
        [];


    resultTableBody.innerHTML =
        `
        <tr>

            <td colspan="3">
                No batch results yet.
            </td>

        </tr>
        `;


    matrixCount.textContent =
        "";


    setProgress(
        0,
        "Waiting"
    );
}


// ============================================================
// HTML SAFETY
// ============================================================

function escapeHtml(
    value
) {

    return String(
        value
    )
    .replaceAll(
        "&",
        "&amp;"
    )
    .replaceAll(
        "<",
        "&lt;"
    )
    .replaceAll(
        ">",
        "&gt;"
    )
    .replaceAll(
        '"',
        "&quot;"
    )
    .replaceAll(
        "'",
        "&#039;"
    );
}


// ============================================================
// START
// ============================================================

initializeApp();