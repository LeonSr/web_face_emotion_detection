const video = document.getElementById('video')

Promise.all([
  faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
  faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
  faceapi.nets.faceRecognitionNet.loadFromUri('/models'),
  faceapi.nets.faceExpressionNet.loadFromUri('/models'),
  faceapi.nets.ssdMobilenetv1.loadFromUri('./models'),
  faceapi.nets.ageGenderNet.loadFromUri('./models'),
]).then(startVideo)

function startVideo() {
  navigator.getUserMedia(
    { video: {} },
    stream => video.srcObject = stream,
    err => console.error(err)
  )
}

video.addEventListener('play', async () => {
  const canvas = faceapi.createCanvasFromMedia(video)
  document.body.append(canvas)
  const displaySize = { width: video.width, height: video.height }
  faceapi.matchDimensions(canvas, displaySize)
  const refFace = await faceapi.fetchImage('./images/sina.jpg')
  let refDetection = await faceapi.detectSingleFace(refFace).withFaceLandmarks().withFaceDescriptor()
  const labeledFace = new faceapi.LabeledFaceDescriptors(
  'sina',
  [refDetection.descriptor]
)
  let faceMatcher = new faceapi.FaceMatcher(labeledFace, 0.50)

  setInterval(async () => {

    const detections = await faceapi.detectAllFaces(video, new faceapi.TinyFaceDetectorOptions()).withFaceLandmarks().withFaceDescriptors().withFaceExpressions().withAgeAndGender()
    const resizedDetections = faceapi.resizeResults(detections, displaySize)
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height)
    faceapi.draw.drawDetections(canvas, resizedDetections)
    faceapi.draw.drawFaceLandmarks(canvas, resizedDetections)
    faceapi.draw.drawFaceExpressions(canvas, resizedDetections)
    resizedDetections.forEach(face => {
      const { age, gender } = face;
      const genderText = `${gender}`
      const ageText = `${Math.round(age)} years`
      const textField = new faceapi.draw.DrawTextField([genderText, ageText], face.detection.box.bottomRight)
      textField.draw(canvas)
    });

    resizedDetections.forEach(face => {
      const bestMatch = faceMatcher.findBestMatch(face.descriptor);

      if (bestMatch.label === "unknown") {
        return
      }

      // 🎯 Draw label in top-right corner of the bounding box
      const box = face.detection.box;
      const labelPos = {
        x: box.x + box.width - 60,
        y: box.y - 10
      };

      const text = new faceapi.draw.DrawTextField(
        [bestMatch.label],
        labelPos
      );

      text.draw(canvas);
    })
  }, 100)
})