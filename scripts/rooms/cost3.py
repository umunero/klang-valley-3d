import json,sys
edits=json.load(open(sys.argv[2]))
src=open(sys.argv[1]).read().replace('__EDITS__',json.dumps(edits))
open(sys.argv[3],'w').write(src)
