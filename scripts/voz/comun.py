import sherpa_onnx as so,numpy as np,soundfile as sf,librosa,subprocess,glob,re,unicodedata
def rd(f,sr=16000):
    b=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(b,np.float32)
def emb(m):
    e=so.SpeakerEmbeddingExtractor(so.SpeakerEmbeddingExtractorConfig(model=m,num_threads=2))
    def f(x):
        s=e.create_stream(); s.accept_waveform(16000,x); s.input_finished(); v=np.array(e.compute(s)); return v/np.linalg.norm(v)
    return f
def f0(x):
    f,_,_=librosa.pyin(x,fmin=90,fmax=420,sr=16000,frame_length=1024); f=f[~np.isnan(f)]; return np.percentile(f,[10,50,90]).round()
def asr():
    d='sherpa-onnx-whisper-small/small'
    r=so.OfflineRecognizer.from_whisper(encoder=d+'-encoder.int8.onnx',decoder=d+'-decoder.int8.onnx',tokens=d+'-tokens.txt',language='es',task='transcribe',num_threads=2)
    def one(x):
        s=r.create_stream(); s.accept_waveform(16000,x); r.decode_stream(s); return s.result.text
    def f(x):
        out=[];i=0
        while i<len(x):
            j=min(len(x),i+16000*26)
            if j<len(x):
                w=x[j-16000*8:j]; e=np.convolve(w**2,np.ones(4000),'same')[::400]; j=j-16000*8+int(np.argmin(e))*400
            out.append(one(x[i:j])); i=j
        return ' '.join(out)
    return f
