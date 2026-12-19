import { LangAssistant } from '../../components/lang/LangAssistant';
import { CourseContext, LR } from '../../lib/course';

export default function Assistant() {
  return (
    <CourseContext.Provider value={LR}>
      <LangAssistant />
    </CourseContext.Provider>
  );
}
